import { useEffect, type PointerEvent } from 'react'
import styles from './WalkCheck.module.css'
import type { JoystickProps } from './WalkScreen.types'

/**
 * The jump button of a touch screen, in the lower left corner of the map, across from the
 * stick: a press makes the character jump once, as Space does on a keyboard.
 */
export function JumpButton({ stick }: JoystickProps) {
  // Gone while held (the screen switched to keys): the next press must jump again.
  useEffect(() => () => stick.jump(false), [stick])

  const press = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    stick.jump(true)
  }
  const letGo = () => stick.jump(false)

  // Hidden from screen readers like the stick: it repeats Space, and only for a finger.
  return (
    <div
      className={styles.jump}
      aria-hidden="true"
      onPointerDown={press}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      ↑
    </div>
  )
}
