import { formatDuration } from '@/shared/lib/format'
import type { WalkState } from '../model/useWalk'
import styles from './WalkCheck.module.css'

function standing(state: WalkState): string {
  if (state.status === 'loading') return 'loading the map'
  if (state.status === 'error') return 'the map did not load'
  const { check } = state
  if (!check) return 'in the air'
  if (check.fell) return 'fell through the surface'
  return check.grounded ? `on the surface · ${formatDuration(check.groundedFor)}` : 'in the air'
}

export function WalkHud({ state }: { state: WalkState }) {
  const crossed = state.status === 'ready' && state.check?.crossed
  return (
    <ul className={styles.hud} aria-live="polite">
      <li>character</li>
      <li>{standing(state)}</li>
      {crossed && <li>crossed edge to edge ✓</li>}
      <li>size is for viewing only</li>
    </ul>
  )
}
