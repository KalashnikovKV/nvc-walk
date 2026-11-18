import styles from './Button.module.css'
import { ButtonVariant } from './Button.types'

/** Class names for anything that looks like a button: <button>, router <Link>, download <a>. */
export const buttonClassName = (variant: ButtonVariant = ButtonVariant.Primary) =>
  `${styles.button} ${styles[variant]}`
