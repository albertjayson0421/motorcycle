/** The meaning behind a colour. Always pair it with words, because not everyone sees the colour. */
export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

/** The colour of a lamp. What shines uses `bg-current`, so its glow gets the same colour. */
export const lampColors: Record<Tone, string> = {
  neutral: 'text-control/70',
  info: 'text-lamp',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}
