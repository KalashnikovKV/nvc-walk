import { Alert, AlertTone } from '@/components'
import { BundleCheckKind, isComplete } from '@/data'
import { MAX_CAPTURE_BYTES, visuallyHidden } from '@/res'
import { formatFileSize } from '@/utils'
import type { PartsChecklistProps } from './MapsScreen.types'
import styles from './PartsChecklist.module.css'

/** What the checked zip holds: the parts of a capture found and missing, or why it is refused. */
export function PartsChecklist({ check }: PartsChecklistProps) {
  if (check.kind === BundleCheckKind.NotZip) {
    return (
      <Alert tone={AlertTone.Error}>
        This file is not a zip archive. Choose the capture .zip file.
      </Alert>
    )
  }
  if (check.kind === BundleCheckKind.TooLarge) {
    return (
      <Alert tone={AlertTone.Error}>
        This file is larger than {formatFileSize(MAX_CAPTURE_BYTES)}, the most NVC Maps accepts.
        Record a shorter capture.
      </Alert>
    )
  }
  const complete = isComplete(check)
  return (
    <div className={styles.check}>
      <ul className={styles.parts} aria-label="Parts of the capture">
        {check.parts.map((part) => (
          <li key={part.label} data-present={part.present}>
            <span aria-hidden="true">{part.present ? '✓' : '✕'}</span> {part.label}{' '}
            <span className={styles.file}>{part.file}</span>
            <span className={visuallyHidden}>{part.present ? ' — found' : ' — missing'}</span>
          </li>
        ))}
      </ul>
      {complete ? (
        <Alert tone={AlertTone.Success}>The capture has everything the map needs.</Alert>
      ) : (
        <Alert tone={AlertTone.Error}>
          Some parts are missing. Send the capture again from the NVC Maps app, or choose the full
          zip.
        </Alert>
      )}
    </div>
  )
}
