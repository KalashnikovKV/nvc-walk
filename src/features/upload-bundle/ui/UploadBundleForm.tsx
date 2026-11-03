import { useState, type FormEvent } from 'react'
import type { Job } from '@/entities/job'
import { Alert } from '@/shared/ui/alert'
import { Button } from '@/shared/ui/button'
import { QueryError } from '@/shared/ui/query-error'
import { useUploadBundle } from '../api/uploadBundle'
import { inspectBundle, type BundleCheck } from '../model/inspectBundle'
import { BundleDropzone } from './BundleDropzone'
import styles from './UploadBundleForm.module.css'

type Selection = { file: File; check: BundleCheck | null }

function CheckResult({ check }: { check: BundleCheck }) {
  switch (check.kind) {
    case 'ready':
      return <Alert tone="success">Все файлы на месте: видео, позы, метаданные, глубина</Alert>
    case 'incomplete':
      return <Alert tone="error">Не хватает: {check.missing.join(', ')}.</Alert>
    case 'not-zip':
      return <Alert tone="error">Файл не похож на zip.</Alert>
  }
}

export function UploadBundleForm({ onUploaded }: { onUploaded: (job: Job) => void }) {
  const [selection, setSelection] = useState<Selection | null>(null)
  const [consent, setConsent] = useState(false)
  const [progress, setProgress] = useState(0)
  const upload = useUploadBundle(setProgress)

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
    upload.mutate(selection.file, { onSuccess: onUploaded })
  }

  const ready = selection?.check?.kind === 'ready'
  return (
    <form className={styles.form} onSubmit={submit}>
      <BundleDropzone file={selection?.file ?? null} disabled={upload.isPending} onFile={select} />
      {selection?.check && <CheckResult check={selection.check} />}
      <label className={styles.consent}>
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
        />
        Снимаю своё место или место с разрешения владельца; лиц крупным планом в кадре нет
      </label>
      {upload.isPending && (
        <progress
          className={styles.progress}
          value={progress}
          max={1}
          aria-label="Отправка съёмки"
        />
      )}
      {upload.error && <QueryError error={upload.error} />}
      <div className={styles.actions}>
        <Button type="submit" disabled={!ready || !consent || upload.isPending}>
          Отправить в очередь
        </Button>
        <Button
          variant="secondary"
          disabled={!selection || upload.isPending}
          onClick={() => selection && void select(selection.file)}
        >
          Проверить ещё раз
        </Button>
      </div>
    </form>
  )
}
