import { useEffect, useRef, type PointerEvent } from 'react'
import styles from './WalkCheck.module.css'
import type { JoystickProps } from './WalkScreen.types'

/**
 * The stick in the corner of the map on a touch screen: hold the knob and push it where the
 * character should go. The knob is moved through its style directly, without a render per
 * finger movement; letting go brings it back to the centre and stops the character.
 */
export function Joystick({ stick }: JoystickProps) {
  // Gone while held (the screen switched to keys): the character must not keep walking.
  useEffect(() => () => stick.release(), [stick])
  const knobRef = useRef<HTMLSpanElement>(null)
  const centre = useRef<{ x: number; y: number; radius: number } | null>(null)

  const drawKnob = (x: number, y: number) => {
    // Pointer events reach the ring only while it is on the screen, and the knob with it.
    const knob = knobRef.current as HTMLSpanElement
    knob.style.transform = `translate(${x}px, ${y}px)`
  }
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const at = centre.current
    if (!at) return
    const knob = stick.move(event.clientX - at.x, event.clientY - at.y, at.radius)
    drawKnob(knob.x, knob.y)
  }
  const start = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    centre.current = {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      radius: box.width / 2,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    move(event)
  }
  const end = () => {
    centre.current = null
    stick.release()
    drawKnob(0, 0)
  }

  // Hidden from screen readers: it repeats what the keyboard does, and only for a finger.
  return (
    <div
      className={styles.stick}
      aria-hidden="true"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span ref={knobRef} className={styles.knob} />
    </div>
  )
}
