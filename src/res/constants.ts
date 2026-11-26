// ------------------------------------------------------------------------------ service

/** While a map is queued or building, its status is asked for again this often. */
export const JOB_POLL_MS = 3000

/** How often the sign-in page asks whether the phone has approved this computer. */
export const PAIRING_POLL_MS = 2000

/** The largest capture the service accepts (its NVC_MAX_UPLOAD_BYTES). */
export const MAX_CAPTURE_BYTES = 400 * 1024 * 1024

/**
 * The capture terms the user accepts before sending a capture (own place or the owner's
 * permission, no people, documents or screens in the frame), by the date of their text. The
 * service keeps it with the capture; the phone app uses the same date for the same text.
 */
export const TERMS_VERSION = '2026-11-26'

/** Side of the sign-in QR code, in CSS pixels. */
export const PAIRING_QR_SIZE_PX = 240

// ------------------------------------------------------------------------------ walk check

/** Acceptance of US-4.1: stand on the collision this long, then cross the map edge to edge. */
export const STAND_SECONDS = 5

/** Share of the map's width or depth a walk has to cover to count as edge to edge. */
export const CROSS_SHARE = 0.85

/** Feet this far below the lowest point of the floor mean the character fell through. */
export const FALL_MARGIN_M = 0.02

/** Character height on the walk screen, in centimetres; it changes only the view. */
export const CHARACTER_HEIGHT_CM = { min: 4, max: 30, initial: 11 } as const

// ------------------------------------------------------------------------------ capture photo

/** The capture photo and the map drawn from its camera are at most this tall. */
export const CAPTURE_VIEW_MAX_HEIGHT_PX = 420
