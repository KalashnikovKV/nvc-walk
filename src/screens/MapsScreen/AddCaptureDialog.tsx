import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button, ButtonVariant, Dialog, QueryError } from '@/components'
import { inspectBundle, isComplete, type BundleCheck } from '@/data'
import { useUploadCapture } from '@/data/hooks'
import { routes } from '@/res'
import styles from './AddCaptureDialog.module.css'
import { BundleDropzone } from './BundleDropzone'
import { PartsChecklist } from './PartsChecklist'

type Selection = { file: File; check: BundleCheck | null }

/** Adds a capture zip from this computer; opened from My maps, closed with Cancel or Esc. */
export function AddCaptureDialog() {
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [consent, setConsent] = useState(false)
  const upload = useUploadCapture()
  const navigate = useNavigate()

  // Esc closes the native dialog at once, so it always closes here too. While a file is being
  // sent the form is kept: opening the dialog again shows the progress, or why it failed.
  const close = () => {
    setOpen(false)
    if (upload.isPending) return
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
            I recorded my own place, or have the owner&apos;s permission, and there are no people,
            documents or screens in the frame.
          </label>
          <p className={styles.terms}>
            You answer for what is in the frame; the service keeps the date of these terms with the
            capture.{' '}
            <a href={routes.privacy()} target="_blank" rel="noreferrer">
              Privacy
            </a>
          </p>
          {upload.isPending && (
            <progress
              className={styles.progress}
              value={upload.progress}
              max={1}
              aria-label="Sending the capture"
            />
          )}
          {upload.error && <QueryError error={upload.error} />}
          <div className={styles.actions}>
            <Button variant={ButtonVariant.Secondary} disabled={upload.isPending} onClick={close}>
              Cancel
            </Button>
            <Button type="submit" busy={upload.isPending} disabled={!ready || !consent}>
              {upload.isPending ? 'Sending…' : 'Build map'}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  )
}
