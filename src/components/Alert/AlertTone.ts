/** How an alert reads: a failure, a success, or plain information. */
export const AlertTone = {
  Error: 'error',
  Success: 'success',
  Info: 'info',
} as const

export type AlertTone = (typeof AlertTone)[keyof typeof AlertTone]
