import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary'

/** Class names for anything that looks like a button: <button>, router <Link>, download <a>. */
export const buttonClassName = (variant: ButtonVariant = 'primary') =>
  `${styles.button} ${styles[variant]}`
