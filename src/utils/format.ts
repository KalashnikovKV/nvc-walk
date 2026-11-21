const LOCALE = 'en-GB'

const dateTime = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})
const integer = new Intl.NumberFormat(LOCALE)
const oneDecimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 })
const meters = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** One digit after the point, none when it is a whole number: 4.5, 12. */
export const formatOneDecimal = (value: number) => oneDecimal.format(value)

/** 3 Nov, 17:03 */
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

export const formatCount = (value: number) => integer.format(value)

export const formatMeters = (value: number) => meters.format(value)

export function formatFileSize(bytes: number): string {
  const kilobytes = bytes / 1024
  if (kilobytes < 1024) return `${integer.format(Math.max(1, Math.round(kilobytes)))} KB`
  return `${formatOneDecimal(kilobytes / 1024)} MB`
}

/** Seconds as m:ss, the way the walk HUD shows standing time. */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** How long ago a status was fetched: just now, 12 s ago, 3 min ago. */
export function formatAgo(seconds: number): string {
  if (seconds < 5) return 'just now'
  if (seconds < 60) return `${Math.floor(seconds)} s ago`
  return `${Math.floor(seconds / 60)} min ago`
}
