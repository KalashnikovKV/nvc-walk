import { WalkStepState } from '@/data'
import { visuallyHidden } from '@/res'
import styles from './WalkCheck.module.css'
import type { WalkStepsProps } from './WalkScreen.types'

const MARK: Record<WalkStepState, string> = {
  [WalkStepState.Todo]: '',
  [WalkStepState.Done]: '✓',
  [WalkStepState.Failed]: '✕',
}
const SPOKEN: Record<WalkStepState, string> = {
  [WalkStepState.Todo]: 'not done yet',
  [WalkStepState.Done]: 'done',
  [WalkStepState.Failed]: 'failed',
}

/** The walk acceptance as a checklist that closes step by step. */
export function WalkSteps({ steps }: WalkStepsProps) {
  return (
    <section className={styles.steps} aria-labelledby="walk-steps-title">
      <h2 id="walk-steps-title" className={styles.stepsTitle}>
        What to check
      </h2>
      <ul className={styles.stepList}>
        {steps.map((step) => (
          <li key={step.id} className={styles.step} data-state={step.state}>
            <span className={styles.mark} aria-hidden="true">
              {MARK[step.state]}
            </span>
            <span className={styles.stepText}>
              {step.label}
              <span className={visuallyHidden}> — {SPOKEN[step.state]}</span>
              {/* Changes five times a second: not read out; the verdict alert announces the result. */}
              {step.detail && (
                <span className={styles.stepDetail} aria-hidden="true">
                  {step.detail}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
