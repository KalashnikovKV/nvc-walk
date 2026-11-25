import { useState } from 'react'
import { Button, ButtonVariant } from '@/components'
import { api, PackageFile } from '@/data'
import { useCaptureCamera } from '@/data/hooks'
import { CAPTURE_VIEW_MAX_HEIGHT_PX } from '@/res'
import styles from './CaptureCompare.module.css'
import { MapFromCapture } from './MapFromCapture'
import { CompareMode, type CaptureCompareProps } from './WalkScreen.types'

/**
 * The capture photo and the map drawn from the same camera in one frame (US-4.2): switching
 * between them shows at once whether the map matches the real place.
 */
export function CaptureCompare({ jobId }: CaptureCompareProps) {
  const { data: camera, isPending, isError, isFetching, refetch } = useCaptureCamera(jobId)
  const [mode, setMode] = useState<CompareMode>(CompareMode.Photo)
  // The map is drawn once, on first sight, and then only hidden: a new WebGL view per switch is slow.
  const [mapShown, setMapShown] = useState(false)
  const [photoFailed, setPhotoFailed] = useState(false)
  const ratio = camera ? camera.width / camera.height : 4 / 3

  return (
    <section className={styles.compare} aria-labelledby="capture-compare-title">
      <div className={styles.head}>
        <h2 id="capture-compare-title" className={styles.title}>
          Compare with the real place
        </h2>
        {camera && (
          <div className={styles.switch} role="group" aria-label="What to show">
            <button
              type="button"
              aria-pressed={mode === CompareMode.Photo}
              onClick={() => setMode(CompareMode.Photo)}
            >
              Photo
            </button>
            <button
              type="button"
              aria-pressed={mode === CompareMode.Map}
              onClick={() => {
                setMode(CompareMode.Map)
                setMapShown(true)
              }}
            >
              Map
            </button>
          </div>
        )}
      </div>

      {/* The frame takes the proportions of the photo, known only once its camera is read. */}
      <div
        className={styles.frame}
        style={{
          aspectRatio: String(ratio),
          maxWidth: `${Math.round(CAPTURE_VIEW_MAX_HEIGHT_PX * ratio)}px`,
        }}
      >
        {photoFailed ? (
          <div className={styles.missing}>The capture photo is not available</div>
        ) : (
          <img
            src={api.jobs.fileUrl(jobId, PackageFile.CapturePhoto)}
            alt="This place as the capture camera saw it"
            hidden={mode === CompareMode.Map}
            onError={() => setPhotoFailed(true)}
          />
        )}
        {camera && mapShown && (
          <MapFromCapture jobId={jobId} camera={camera} hidden={mode !== CompareMode.Map} />
        )}
      </div>

      <p className={styles.note}>
        {isPending
          ? 'Loading the camera position…'
          : camera
            ? 'The map is drawn from the same camera as the photo. If the outlines match, the map is right.'
            : isError
              ? 'The photo position could not be loaded, so only the photo is shown. Try again.'
              : 'This build has no camera position, so only the photo is shown.'}
      </p>
      {isError && (
        <Button variant={ButtonVariant.Secondary} busy={isFetching} onClick={() => void refetch()}>
          Try again
        </Button>
      )}
    </section>
  )
}
