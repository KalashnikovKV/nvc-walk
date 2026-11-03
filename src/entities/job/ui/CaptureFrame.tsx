import { useState } from 'react'
import { packageFileUrl } from '../api/jobApi'
import styles from './CaptureFrame.module.css'

/** The capture photo next to the map, so the map can be compared with the real place. */
export function CaptureFrame({ jobId }: { jobId: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <figure className={styles.frame}>
      {failed ? (
        <div className={styles.missing}>Кадр съёмки недоступен</div>
      ) : (
        <img
          src={packageFileUrl(jobId, 'frame.jpg')}
          alt="Кадр съёмки этого участка"
          onError={() => setFailed(true)}
        />
      )}
      <figcaption>Исходный кадр · та же камера</figcaption>
    </figure>
  )
}
