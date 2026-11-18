import styles from './Alert.module.css'
import { AlertTone, type AlertProps } from './Alert.types'

// An error interrupts screen readers; success and progress are announced politely.
const ROLE: Record<AlertTone, 'alert' | 'status'> = {
  [AlertTone.Error]: 'alert',
  [AlertTone.Success]: 'status',
  [AlertTone.Info]: 'status',
}

export function Alert({ tone, children }: AlertProps) {
  return (
    <p className={`${styles.alert} ${styles[tone]}`} role={ROLE[tone]}>
      {children}
    </p>
  )
}
