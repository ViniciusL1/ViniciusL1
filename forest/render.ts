import type { Snapshot, Week } from './domain.ts'
import { grow } from './growth.ts'

function tree(week: Week, i: number) {
  const { height, width, tiers, lean, color } = grow(week)
  const x = 39 + 22 * i
  const y = Math.round(244 + 10 * Math.sin(i / 5) - 6 * Math.cos(i / 3))
  const title = '<title>' + week.start + ' · ' + week.count + ' contributions</title>'
  if (!height) return `    <g transform="translate(${x} ${y})">${title}<ellipse rx="4" ry="2" fill="#648e88"/></g>`
  const crown = Array.from({ length: tiers }, (_, j) => {
    const t = (j + 1) / tiers
    const w = Math.round(width * (.32 + .68 * t))
    const base = -Math.round(height * (.69 - .57 * t))
    const tip = -Math.round(height * (1 - .63 * j / tiers))
    return `M0 ${tip}Q-2 ${base - 5} -${w} ${base}l${w} -2 ${w} 3Q3 ${base - 5} 0 ${tip}Z`
  }).join(' ')
  return `    <g transform="translate(${x} ${y}) skewX(${lean})">
      ${title}
      <path stroke="#55484a" stroke-width="3" d="M0 0V-${height - 6}"/>
      <path fill="${color}" d="${crown}"/>
    </g>`
}

export function render({ weeks, languages }: Snapshot) {
  const total = weeks.reduce((sum, w) => sum + w.count, 0)
  const active = weeks.filter(w => w.count).length
  const end = new Date(Date.parse(weeks[51].start) + 6 * 86400000).toISOString().slice(0, 10)
  const counts = new Map<string, number>()
  for (const name of languages) counts.set(name, (counts.get(name) ?? 0) + 1)
  const top = [...counts].sort(([a, n], [b, m]) => m - n || (a < b ? -1 : 1))
    .slice(0, 3).map(([name, n]) => name + ' × ' + n).join('   ·   ')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 360">
  <title>${total} contributions over 52 weeks ending ${end}</title>
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="#93d6dc"/><stop offset="1" stop-color="#fff0cb"/>
    </linearGradient>
  </defs>
  <path fill="url(#sky)" d="M0 0H1200V288H0Z"/>
  <circle cx="983" cy="103" r="42" fill="#fff9d9"/>
  <path fill="#b19789" opacity=".46" d="M0 144L137 98 299 179 471 112 604 173 675 158 791 198 934 164 1116 79 1200 118V268H0Z"/>
  <path fill="#648e88" opacity=".52" d="M0 154Q240 227 450 190T754 199T1200 142V280H0Z"/>
  <path fill="#d2dcc1" d="M0 231Q170 211 300 229T700 222T1200 216V287H0Z"/>
  <g id="weeks">
${weeks.map(tree).join('\n')}
  </g>
  <path fill="#123c42" d="M0 275Q180 259 423 274T841 271T1200 265V360H0Z"/>
  <g font-family="Georgia, serif" fill="#123c42">
    <text x="30" y="48" font-size="34">${total} contributions · ${active} active weeks</text>
    <text x="1170" y="46" text-anchor="end" font-size="26">${weeks[0].start} — ${end}</text>
    <text x="600" y="327" text-anchor="middle" font-size="29" fill="#fff9d9">${top ? 'Primary languages by repo   ·   ' + top : 'No primary languages reported'}</text>
  </g>
</svg>\n`
}
