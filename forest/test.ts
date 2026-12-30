import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { snapshot, period } from './domain.ts'
import { collect } from './github.ts'
import { grow } from './growth.ts'
import { render } from './render.ts'
import { update } from './update.ts'

const date = new Date('2026-12-30')
const days = Array.from({ length: 364 }, (_, i) => ({
  date: new Date(Date.UTC(2025, 11, 28 + i)).toISOString().slice(0, 10),
  contributionCount: i < 3 ? 2 : 0
}))

test('52 Sunday to Saturday weeks, stable within a week', () => {
  assert.deepEqual(period(date), { from: '2025-12-28', to: '2026-12-26' })
  assert.deepEqual(period(new Date('2026-12-27')), period(date))
  const data = snapshot(days, [], date)
  assert.equal(data.weeks.length, 52)
  assert.deepEqual(data.weeks[0], { start: '2025-12-28', count: 6, active: 3 })
  assert.equal(grow(data.weeks[1]).height, 0)
  assert.ok(grow(data.weeks[0]).height > grow({ ...data.weeks[0], count: 1 }).height)
  assert.equal(render(data), render(snapshot([...days].reverse(), [], date)))
})

test('reject missing, duplicate, negative and invalid data', () => {
  for (const input of [days.slice(1), [days[1], ...days.slice(1)],
    [{ ...days[0], contributionCount: -1 }, ...days.slice(1)]]) {
    assert.throws(() => snapshot(input, [], date))
  }
  assert.throws(() => snapshot(days, ['<script>'], date))
})

test('read paginated GraphQL and verify totals', async () => {
  let page = 0
  let totalContributions = 6
  const request = async () => Response.json({ data: { user: {
    contributionsCollection: { contributionCalendar: {
      totalContributions, weeks: [{ contributionDays: days }]
    } },
    repositories: {
      nodes: [{ primaryLanguage: { name: 'Java' } }],
      pageInfo: { hasNextPage: page++ === 0, endCursor: 'next' }
    }
  } } })
  assert.deepEqual((await collect('test', date, request)).languages, ['Java', 'Java'])
  totalContributions++
  await assert.rejects(collect('test', date, request))
})

test('HTTP and GraphQL errors preserve previous file, success replaces it', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'forest-'))
  const path = join(dir, 'forest.svg')
  try {
    await writeFile(path, '<svg/>')
    for (const response of [new Response(null, { status: 503 }), Response.json({ errors: [{}] })]) {
      await assert.rejects(update(path, () => collect('test', date, async () => response)))
      assert.equal(await readFile(path, 'utf8'), '<svg/>')
    }
    await update(path, async () => snapshot(days, [], date))
    assert.equal(await readFile(path, 'utf8'), render(snapshot(days, [], date)))
  } finally {
    await rm(dir, { recursive: true })
  }
})
