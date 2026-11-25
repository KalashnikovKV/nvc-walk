import type { ButtonHTMLAttributes } from 'react'
import styles from './Button.module.css'
import { buttonClassName, ButtonVariant } from './buttonClassName'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  /** The press is being answered: a spinner before the label, and no second press. */
  busy?: boolean
}

export function Button({
  variant = ButtonVariant.Primary,
  className,
  type = 'button',
  busy = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const base = buttonClassName(variant)
  return (
    <button
      type={type}
      className={className ? `${base} ${className}` : base}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  )
}
