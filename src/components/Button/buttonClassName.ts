import styles from './Button.module.css'

/** The main action of a screen, or a second, safe one. */
export const ButtonVariant = {
  Primary: 'primary',
  Secondary: 'secondary',
} as const

export type ButtonVariant = (typeof ButtonVariant)[keyof typeof ButtonVariant]

/** Class names for anything that looks like a button: <button>, router <Link>, download <a>. */
export const buttonClassName = (variant: ButtonVariant = ButtonVariant.Primary) =>
  `${styles.button} ${styles[variant]}`
