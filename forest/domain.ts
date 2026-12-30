export type Day = { date: string; contributionCount: number }
export type Week = { start: string; count: number; active: number }
export type Snapshot = { weeks: Week[]; languages: string[] }

const day = 86400000
const iso = (time: number) => new Date(time).toISOString().slice(0, 10)

export function period(now: Date) {
  const sunday = Date.parse(iso(now.getTime())) - now.getUTCDay() * day
  return { from: iso(sunday - 364 * day), to: iso(sunday - day) }
}

export function snapshot(days: Day[], languages: string[], now: Date): Snapshot {
  const { from } = period(now)
  const ordered = [...days].sort((a, b) => a.date.localeCompare(b.date))
  if (ordered.length !== 364 || !Array.isArray(languages) ||
      languages.some(name => typeof name !== 'string' || !/^[\w .+#-]+$/.test(name))) {
    throw Error('Incomplete calendar or invalid languages')
  }
  const weeks: Week[] = []
  ordered.forEach(({ date, contributionCount: n }, i) => {
    if (date !== iso(Date.parse(from) + i * day) || !Number.isSafeInteger(n) || n < 0) {
      throw Error('Unexpected day or count at ' + i)
    }
    if (i % 7 === 0) weeks.push({ start: date, count: 0, active: 0 })
    const week = weeks[Math.floor(i / 7)]
    week.count += n
    if (n) week.active++
  })
  return { weeks, languages }
}
