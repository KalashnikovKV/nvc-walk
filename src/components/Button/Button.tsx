import type { ButtonHTMLAttributes } from 'react'
import { buttonClassName, ButtonVariant } from './buttonClassName'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }

export function Button({
  variant = ButtonVariant.Primary,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const base = buttonClassName(variant)
  return <button type={type} className={className ? `${base} ${className}` : base} {...props} />
}
