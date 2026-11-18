import { useState, type DragEvent } from 'react'
import { visuallyHidden } from '@/res'
import { formatFileSize } from '@/utils'
import styles from './BundleDropzone.module.css'
import type { BundleDropzoneProps } from './MapsScreen.types'

export function BundleDropzone({ file, disabled, onFile }: BundleDropzoneProps) {
  const [dragging, setDragging] = useState(false)

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    const dropped = event.dataTransfer.files[0]
    if (dropped && !disabled) onFile(dropped)
  }

  return (
    <label
      className={dragging ? `${styles.dropzone} ${styles.dragging}` : styles.dropzone}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <span className={styles.title}>Drop the capture .zip here or choose a file</span>
      {file
        ? `${file.name} · ${formatFileSize(file.size)}`
        : 'The zip from the NVC Maps app: video, camera poses, metadata and LiDAR depth'}
      <input
        className={visuallyHidden}
        type="file"
        accept=".zip,application/zip"
        disabled={disabled}
        onChange={(event) => {
          const picked = event.target.files?.[0]
          if (picked) onFile(picked)
          event.target.value = ''
        }}
      />
    </label>
  )
}
