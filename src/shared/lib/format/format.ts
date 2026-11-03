const LOCALE = 'ru-RU'

const dateTime = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})
const integer = new Intl.NumberFormat(LOCALE)
const oneDecimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 })
const meters = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

export const formatCount = (value: number) => integer.format(value)

export const formatMeters = (value: number) => meters.format(value)

export function formatFileSize(bytes: number): string {
  const kilobytes = bytes / 1024
  if (kilobytes < 1024) return `${integer.format(Math.max(1, Math.round(kilobytes)))} КБ`
  return `${oneDecimal.format(kilobytes / 1024)} МБ`
}

/** Seconds as m:ss, the way the walk HUD shows standing time. */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
