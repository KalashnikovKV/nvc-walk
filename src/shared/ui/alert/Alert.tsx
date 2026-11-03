import type { ReactNode } from 'react'
import styles from './Alert.module.css'

type Tone = 'error' | 'success' | 'info'

const ROLE: Record<Tone, 'alert' | 'status'> = { error: 'alert', success: 'status', info: 'status' }

export function Alert({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <p className={`${styles.alert} ${styles[tone]}`} role={ROLE[tone]}>
      {children}
    </p>
  )
}
