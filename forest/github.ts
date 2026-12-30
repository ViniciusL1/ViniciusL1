import { period, snapshot, type Day } from './domain.ts'

const query = `
  query Forest($from: DateTime!, $to: DateTime!, $cursor: String) {
    user(login: "ViniciusL1") {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
      repositories(first: 100, after: $cursor, privacy: PUBLIC, isFork: false,
                   ownerAffiliations: [OWNER], orderBy: {field: NAME, direction: ASC}) {
        nodes { primaryLanguage { name } }
        pageInfo { hasNextPage endCursor }
      }
    }
  }`

export async function collect(token: string, now: Date, request = fetch) {
  if (!token) throw Error('Missing GITHUB_TOKEN')
  const { from, to } = period(now)
  const languages: string[] = []
  let cursor: string | null = null
  const seen = new Set<string>()
  while (true) {
    const response = await request('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ query, variables: {
        from: from + 'T00:00:00Z', to: to + 'T23:59:59Z', cursor
      } })
    })
    if (!response.ok) throw Error('GitHub HTTP ' + response.status)
    const result = await response.json()
    if (result.errors?.length || !result.data?.user) throw Error('Incomplete GraphQL response')
    const { contributionsCollection, repositories } = result.data.user
    for (const repo of repositories.nodes) {
      if (repo.primaryLanguage !== null) languages.push(repo.primaryLanguage.name)
    }
    const { hasNextPage, endCursor } = repositories.pageInfo
    if (hasNextPage === false) {
      const calendar = contributionsCollection.contributionCalendar
      const days: Day[] = calendar.weeks.flatMap((w: { contributionDays: Day[] }) => w.contributionDays)
      if (days.reduce((sum, d) => sum + d.contributionCount, 0) !== calendar.totalContributions) {
        throw Error('Contribution totals disagree')
      }
      return snapshot(days, languages, now)
    }
    if (!endCursor || seen.has(endCursor)) throw Error('Invalid pagination')
    seen.add(endCursor)
    cursor = endCursor
  }
}
