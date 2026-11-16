import { useMemo, useRef, useState, type ReactNode } from 'react'
import { packageFileUrl } from '@/entities/job'
import { Alert } from '@/shared/ui/alert'
import { useWalk } from '../model/useWalk'
import { walkSteps, walkVerdict } from '../model/walkCheck'
import styles from './WalkCheck.module.css'
import { WalkHud } from './WalkHud'
import { WalkSteps } from './WalkSteps'

const HEIGHT_CM = { min: 4, max: 30, initial: 11 }

type Props = {
  jobId: string
  /** Shown at the top of the side panel: the comparison with the capture photo. */
  capture?: ReactNode
}

/** Walk the collision of a finished job next to its capture photo (US-4.1–4.3). */
export function WalkCheck({ jobId, capture }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [heightCm, setHeightCm] = useState(HEIGHT_CM.initial)
  const source = useMemo(
    () => ({
      mapUrl: packageFileUrl(jobId, 'map.glb'),
      collisionUrl: packageFileUrl(jobId, 'collision.glb'),
    }),
    [jobId],
  )
  const walk = useWalk(canvasRef, source, heightCm / 100)
  const check = walk.status === 'ready' ? walk.check : null
  const verdict = check ? walkVerdict(check) : null

  return (
    <div className={styles.layout}>
      <div className={styles.main}>
        <div className={styles.viewport}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            tabIndex={0}
            aria-label="Map with the character. Move with W A S D or the arrow keys."
          />
          <WalkHud state={walk} />
        </div>
        {walk.status === 'error' && (
          <Alert tone="error">The map did not load. Reload the page to try again.</Alert>
        )}
        <WalkSteps steps={walkSteps(check)} />
        {verdict && <Alert tone={verdict.tone}>{verdict.text}</Alert>}
      </div>
      <aside className={styles.panel} aria-label="Map check">
        {capture}
        <p className={styles.note}>
          The game developer chooses the scale when importing the package.
        </p>
        <label className={styles.height}>
          Character height (view only): {heightCm} cm
          <input
            type="range"
            min={HEIGHT_CM.min}
            max={HEIGHT_CM.max}
            value={heightCm}
            onChange={(event) => setHeightCm(Number(event.target.value))}
          />
        </label>
      </aside>
    </div>
  )
}
