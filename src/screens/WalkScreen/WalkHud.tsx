import { WalkStatus, type WalkState } from '@/data'
import { formatDuration } from '@/utils'
import styles from './WalkCheck.module.css'
import type { WalkHudProps } from './WalkScreen.types'

function standing(state: WalkState): string {
  if (state.status === WalkStatus.Loading) return 'loading the map'
  if (state.status === WalkStatus.Error) return 'the map did not load'
  const { progress } = state
  if (!progress) return 'in the air'
  if (progress.fell) return 'fell through the surface'
  return progress.grounded
    ? `on the surface · ${formatDuration(progress.groundedFor)}`
    : 'in the air'
}

/** What the character is doing, over the 3D view. */
export function WalkHud({ state }: WalkHudProps) {
  const crossed = state.status === WalkStatus.Ready && state.progress?.crossed
  return (
    <ul className={styles.hud} aria-live="polite">
      <li>character</li>
      <li>{standing(state)}</li>
      {crossed && <li>crossed edge to edge ✓</li>}
      <li>size is for viewing only</li>
    </ul>
  )
}
