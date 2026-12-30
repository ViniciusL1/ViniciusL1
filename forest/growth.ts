import type { Week } from './domain.ts'

export function grow({ start, count, active }: Week) {
  // Anchor variation to the Sunday, so surviving trees keep their shape.
  const seed = Math.floor(Date.parse(start) / 604800000)
  return {
    height: count ? Math.round(44 + 17 * Math.log2(1 + Math.min(count, 128))) : 0,
    tiers: 2 + active,
    width: 10 + active,
    lean: (seed * 17 % 9) - 4,
    color: ['#28615e', '#39746b', '#205659', '#123c42'][Math.floor(active / 2)]
  }
}
