import { useEffect, useRef, useState } from 'react'
import { packageFileUrl } from '@/entities/job'
import type { CaptureCamera } from '../model/captureCamera'
import { renderFromCapture } from '../model/renderFromCapture'
import { useCaptureCamera } from '../model/useCaptureCamera'
import styles from './CaptureCompare.module.css'

type Mode = 'photo' | 'map'

const MAX_HEIGHT_PX = 420

/**
 * The capture photo and the map drawn from the same camera in one frame (US-4.2): switching
 * between them shows at once whether the map matches the real place.
 */
export function CaptureCompare({ jobId }: { jobId: string }) {
  const { data: camera, isPending } = useCaptureCamera(jobId)
  const [mode, setMode] = useState<Mode>('photo')
  const [photoFailed, setPhotoFailed] = useState(false)
  const ratio = camera ? camera.width / camera.height : 4 / 3

  return (
    <section className={styles.compare} aria-labelledby="capture-compare-title">
      <div className={styles.head}>
        <h2 id="capture-compare-title" className={styles.title}>
          Сравнение с местом съёмки
        </h2>
        {camera && (
          <div className={styles.switch} role="group" aria-label="Что показать">
            <button type="button" aria-pressed={mode === 'photo'} onClick={() => setMode('photo')}>
              Фото
            </button>
            <button type="button" aria-pressed={mode === 'map'} onClick={() => setMode('map')}>
              Карта
            </button>
          </div>
        )}
      </div>

      <div
        className={styles.frame}
        style={{ aspectRatio: String(ratio), maxWidth: `${Math.round(MAX_HEIGHT_PX * ratio)}px` }}
      >
        {photoFailed ? (
          <div className={styles.missing}>Кадр съёмки недоступен</div>
        ) : (
          <img
            src={packageFileUrl(jobId, 'frame.jpg')}
            alt="Кадр съёмки этого участка"
            hidden={mode === 'map'}
            onError={() => setPhotoFailed(true)}
          />
        )}
        {camera && mode === 'map' && <MapFromCapture jobId={jobId} camera={camera} />}
      </div>

      <p className={styles.note}>
        {isPending
          ? 'Загружаем данные о камере…'
          : camera
            ? 'Карта показана с той же камеры, что и фото. Совпадают очертания — карта собрана верно.'
            : 'Для этой сборки нет данных о камере, поэтому показано только фото.'}
      </p>
    </section>
  )
}

function MapFromCapture({ jobId, camera }: { jobId: string; camera: CaptureCamera }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const controller = new AbortController()
    let dispose = () => {}
    renderFromCapture(canvas, packageFileUrl(jobId, 'map.glb'), camera, controller.signal).then(
      (view) => {
        if (controller.signal.aborted) view.dispose()
        else dispose = () => view.dispose()
      },
      () => {
        if (!controller.signal.aborted) setFailed(true)
      },
    )
    return () => {
      controller.abort()
      dispose()
    }
  }, [jobId, camera])

  if (failed) return <div className={styles.missing}>Карта не загрузилась</div>
  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      aria-label="Карта с той же камеры, что и фото"
    />
  )
}
