/**
 * The one place the client writes to the console. A failure the screen already explains is
 * still logged with what was being done, so a support case starts from the console, not from
 * guesses. Sending errors to a service later is a change here only.
 */
export const logger = {
  error(context: string, error: unknown): void {
    console.error(`[NVC Maps] ${context}`, error)
  },
}
