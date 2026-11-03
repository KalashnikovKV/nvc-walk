import { formatDuration } from '@/shared/lib/format'
import type { WalkState } from '../model/useWalk'
import styles from './WalkCheck.module.css'

function standing(state: WalkState): string {
  if (state.status === 'loading') return 'загрузка карты'
  if (state.status === 'error') return 'карта не загрузилась'
  const { check } = state
  if (!check) return 'в воздухе'
  if (check.fell) return 'провалился ниже опоры'
  return check.grounded ? `на поверхности · ${formatDuration(check.groundedFor)}` : 'в воздухе'
}

export function WalkHud({ state }: { state: WalkState }) {
  const crossed = state.status === 'ready' && state.check?.crossed
  return (
    <ul className={styles.hud} aria-live="polite">
      <li>опора</li>
      <li>{standing(state)}</li>
      {crossed && <li>от края до края ✓</li>}
      <li>размер только для показа</li>
    </ul>
  )
}
