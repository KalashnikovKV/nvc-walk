import type { ButtonHTMLAttributes } from 'react'

/** The main action of a screen, or a second, safe one. */
export const ButtonVariant = {
  Primary: 'primary',
  Secondary: 'secondary',
} as const

export type ButtonVariant = (typeof ButtonVariant)[keyof typeof ButtonVariant]

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }
