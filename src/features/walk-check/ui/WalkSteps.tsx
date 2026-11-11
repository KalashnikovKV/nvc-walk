import { visuallyHidden } from '@/shared/ui/visually-hidden'
import type { WalkStep, WalkStepState } from '../model/walkCheck'
import styles from './WalkCheck.module.css'

const MARK: Record<WalkStepState, string> = { todo: '', done: '✓', failed: '✕' }
const SPOKEN: Record<WalkStepState, string> = {
  todo: 'не выполнено',
  done: 'выполнено',
  failed: 'не пройдено',
}

/** The walk acceptance as a checklist that closes step by step. */
export function WalkSteps({ steps }: { steps: WalkStep[] }) {
  return (
    <section className={styles.steps} aria-labelledby="walk-steps-title">
      <h2 id="walk-steps-title" className={styles.stepsTitle}>
        Проверка ходьбой
      </h2>
      <ul className={styles.stepList} aria-live="polite">
        {steps.map((step) => (
          <li key={step.id} className={styles.step} data-state={step.state}>
            <span className={styles.mark} aria-hidden="true">
              {MARK[step.state]}
            </span>
            <span className={styles.stepText}>
              {step.label}
              <span className={visuallyHidden}> — {SPOKEN[step.state]}</span>
              {step.detail && <span className={styles.stepDetail}>{step.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
