import type { ReactNode } from 'react'
import styles from './Alert.module.css'
import { AlertTone } from './AlertTone'

export type AlertProps = { tone: AlertTone; children: ReactNode }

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
