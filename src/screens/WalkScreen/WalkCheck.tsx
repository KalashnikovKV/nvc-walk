import { useRef, useState } from 'react'
import { Alert, AlertTone } from '@/components'
import { api, PackageFile, walkSteps, walkVerdict, WalkStatus } from '@/data'
import { createStick, useWalk } from '@/data/scene'
import { CHARACTER_HEIGHT_CM } from '@/res'
import { useCoarsePointer } from '@/utils'
import styles from './WalkCheck.module.css'
import { Joystick } from './Joystick'
import { JumpButton } from './JumpButton'
import { WalkHud } from './WalkHud'
import type { WalkCheckProps } from './WalkScreen.types'
import { WalkSteps } from './WalkSteps'

/** Walk the collision of a finished job next to its capture photo (US-4.1–4.3). */
export function WalkCheck({ jobId, capture }: WalkCheckProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [heightCm, setHeightCm] = useState<number>(CHARACTER_HEIGHT_CM.initial)
  // One stick for the life of the screen: the scene reads it every frame.
  const [stick] = useState(createStick)
  const touch = useCoarsePointer()
  const source = {
    mapUrl: api.jobs.fileUrl(jobId, PackageFile.Map),
    collisionUrl: api.jobs.fileUrl(jobId, PackageFile.Collision),
  }
  const walk = useWalk(canvasRef, source, heightCm / 100, stick)
  const progress = walk.status === WalkStatus.Ready ? walk.progress : null
  const verdict = progress ? walkVerdict(progress) : null

  return (
    <div className={styles.layout}>
      <div className={styles.main}>
        <div className={styles.viewport}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            tabIndex={0}
            aria-label={
              touch
                ? 'Map with the character. Move with the stick in the corner, jump with the round button.'
                : 'Map with the character. Move with W A S D or the arrow keys, jump with Space.'
            }
          />
          <WalkHud state={walk} />
          {touch && <Joystick stick={stick} />}
          {touch && <JumpButton stick={stick} />}
        </div>
        {walk.status === WalkStatus.Error && (
          <Alert tone={AlertTone.Error}>The map did not load. Reload the page to try again.</Alert>
        )}
        <WalkSteps steps={walkSteps(progress)} />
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
            min={CHARACTER_HEIGHT_CM.min}
            max={CHARACTER_HEIGHT_CM.max}
            value={heightCm}
            onChange={(event) => setHeightCm(Number(event.target.value))}
          />
        </label>
      </aside>
    </div>
  )
}
