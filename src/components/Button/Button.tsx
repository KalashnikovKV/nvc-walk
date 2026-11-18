import { ButtonVariant, type ButtonProps } from './Button.types'
import { buttonClassName } from './buttonClassName'

export function Button({
  variant = ButtonVariant.Primary,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const base = buttonClassName(variant)
  return <button type={type} className={className ? `${base} ${className}` : base} {...props} />
}
