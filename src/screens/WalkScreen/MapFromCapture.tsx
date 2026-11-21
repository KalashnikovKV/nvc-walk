import { useEffect, useRef, useState } from 'react'
import { api, PackageFile } from '@/data'
import { renderFromCapture } from '@/data/scene'
import { logger } from '@/utils'
import styles from './CaptureCompare.module.css'
import type { MapFromCaptureProps } from './WalkScreen.types'

/** The map drawn from the camera of the capture photo, to lay over the photo; `hidden` shows the photo. */
export function MapFromCapture({ jobId, camera, hidden }: MapFromCaptureProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    /* v8 ignore next -- @preserve: React sets the ref before any effect runs */
    if (!canvas) return
    const controller = new AbortController()
    let dispose = () => {}
    renderFromCapture(
      canvas,
      api.jobs.fileUrl(jobId, PackageFile.Map),
      camera,
      controller.signal,
    ).then(
      (view) => {
        if (controller.signal.aborted) view.dispose()
        else dispose = () => view.dispose()
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        logger.error('The map from the capture camera did not load', error)
        setFailed(true)
      },
    )
    return () => {
      controller.abort()
      dispose()
    }
  }, [jobId, camera])

  if (failed) {
    return (
      <div className={styles.missing} hidden={hidden}>
        The map did not load
      </div>
    )
  }
  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      hidden={hidden}
      aria-label="The map from the same camera as the photo"
    />
  )
}
