import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { routes } from '@/shared/config/routes'
import { Alert } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { QueryError } from '@/shared/ui/query-error'
import { useUploadBundle } from '../api/uploadBundle'
import { inspectBundle, isComplete, type BundleCheck } from '../model/inspectBundle'
import styles from './AddCaptureDialog.module.css'
import { BundleDropzone } from './BundleDropzone'

type Selection = { file: File; check: BundleCheck | null }

function PartsChecklist({ check }: { check: BundleCheck }) {
  if (check.kind === 'not-zip') {
    return <Alert tone="error">This file is not a zip archive. Choose the capture .zip file.</Alert>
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
        <Alert tone="success">The capture has everything the map needs.</Alert>
      ) : (
        <Alert tone="error">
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
  const upload = useUploadBundle(setProgress)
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
      <Button variant="secondary" onClick={() => setOpen(true)}>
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
            <Button variant="secondary" disabled={upload.isPending} onClick={close}>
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
