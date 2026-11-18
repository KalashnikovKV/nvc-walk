import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Alert, AlertTone, Button, ButtonVariant, Dialog, QueryError } from '@/components'
import { BundleCheckKind, inspectBundle, isComplete, type BundleCheck } from '@/data'
import { useUploadCapture } from '@/data/hooks'
import { routes } from '@/navigation/routes'
import { MAX_CAPTURE_BYTES } from '@/res'
import { formatFileSize } from '@/utils'
import styles from './AddCaptureDialog.module.css'
import { BundleDropzone } from './BundleDropzone'
import type { PartsChecklistProps } from './MapsScreen.types'

type Selection = { file: File; check: BundleCheck | null }

function PartsChecklist({ check }: PartsChecklistProps) {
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
            <span className={styles.hidden}>{part.present ? ' — found' : ' — missing'}</span>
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

/** Adds a capture zip from this computer; opened from My maps, closed with Cancel or Esc. */
export function AddCaptureDialog() {
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [consent, setConsent] = useState(false)
  const [progress, setProgress] = useState(0)
  const upload = useUploadCapture(setProgress)
  const navigate = useNavigate()

  const close = () => {
    if (upload.isPending) return
    setOpen(false)
    setSelection(null)
    setConsent(false)
    upload.reset()
  }

  const select = async (file: File) => {
    upload.reset()
    setSelection({ file, check: null })
    const check = await inspectBundle(file)
    setSelection((current) => (current?.file === file ? { file, check } : current))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!selection) return
    setProgress(0)
    upload.mutate(selection.file, {
      onSuccess: (job) => {
        close()
        navigate(routes.map(job.id))
      },
    })
  }

  const ready = isComplete(selection?.check ?? null)
  return (
    <>
      <Button variant={ButtonVariant.Secondary} onClick={() => setOpen(true)}>
        Add capture file
      </Button>
      <Dialog open={open} title="Add a capture file" onClose={close}>
        <form className={styles.form} onSubmit={submit}>
          <p className={styles.lead}>
            Use this when a capture reached your computer as a .zip file, for example by AirDrop.
            The file is checked here before it is sent.
          </p>
          <BundleDropzone
            file={selection?.file ?? null}
            disabled={upload.isPending}
            onFile={(file) => void select(file)}
          />
          {selection?.check && <PartsChecklist check={selection.check} />}
          <label className={styles.consent}>
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            I recorded my own place, or have the owner&apos;s permission, and there are no close-up
            faces.
          </label>
          {upload.isPending && (
            <progress
              className={styles.progress}
              value={progress}
              max={1}
              aria-label="Sending the capture"
            />
          )}
          {upload.error && <QueryError error={upload.error} />}
          <div className={styles.actions}>
            <Button variant={ButtonVariant.Secondary} disabled={upload.isPending} onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={!ready || !consent || upload.isPending}>
              {upload.isPending ? 'Sending…' : 'Build map'}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
