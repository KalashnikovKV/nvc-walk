import type { ButtonHTMLAttributes } from 'react'
import { buttonClassName, type ButtonVariant } from './buttonClassName'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }

export function Button({ variant = 'primary', className, type = 'button', ...props }: ButtonProps) {
  const base = buttonClassName(variant)
  return <button type={type} className={className ? `${base} ${className}` : base} {...props} />
}
