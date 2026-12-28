const whole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** $12,500, or $12,500.50 when there are cents. */
export const usd = (cents: number) => (cents % 100 ? exact : whole).format(cents / 100)

/** To the nearest dollar, for estimates. */
export const usdWhole = (cents: number) => whole.format(Math.round(cents / 100))

/** $131K or $1.16M, for charts. */
export function usdShort(cents: number): string {
  const dollars = cents / 100
  if (dollars >= 999_500) return `$${(dollars / 1_000_000).toFixed(2)}M`
  if (dollars >= 1000) return `$${Math.round(dollars / 1000)}K`
  return usdWhole(cents)
}

/** The first round amount at or above this one, for the top of a chart. */
export function roundUp(cents: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(cents, 100_00)))
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((n) => n * power).find((n) => n >= cents)!
}

/** Turns "$12,500.50" into cents, or null if it isn't an amount of money. */
export function parseMoney(text: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text.replace(/[$,\s]/g, ''))
  return match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : null
}

/** Cents as they appear in a form: 12500 or 12500.50. */
export const moneyInput = (cents: number) =>
  cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100)

export const plural = (count: number, word: string) =>
  `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`
