import { writeFile, rename, rm } from 'node:fs/promises'
import { collect } from './github.ts'
import { render } from './render.ts'
import type { Snapshot } from './domain.ts'

export async function update(file: string, load: () => Promise<Snapshot>) {
  const svg = render(await load())
  const temp = file + '.' + process.pid + '.tmp'
  try {
    await writeFile(temp, svg, { flag: 'wx' })
    await rename(temp, file)
  } finally {
    await rm(temp, { force: true })
  }
}

if (import.meta.main) {
  await update('assets/scenes/forest.svg', () => collect(process.env.GITHUB_TOKEN ?? '', new Date()))
}
