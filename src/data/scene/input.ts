const BINDINGS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['Space'],
} as const

const BOUND_CODES = new Set<string>(Object.values(BINDINGS).flat())

/** Where to walk, as a share of full speed, and whether the jump key or button is held. */
export type MoveIntent = { forward: number; strafe: number; jump?: boolean }

/** Inputs that take typed letters; a slider or a checkbox does not, so W A S D still walk. */
const TYPED_INPUTS = new Set(['text', 'search', 'email', 'number', 'password', 'url', 'tel'])

/** Whether the focused control needs this key itself: every key in a field that takes text, and
 * the arrows on any other input (a slider moves with them), so the walk does not take them. */
function belongsToControl(target: EventTarget | null, code: string): boolean {
  if (!(target instanceof HTMLElement)) return false
  // Space presses a focused button or link; the character jumps only from the map or the page.
  if (code === 'Space' && target.closest('button, a[href], summary, [role="button"]')) return true
  if (target instanceof HTMLInputElement) {
    return TYPED_INPUTS.has(target.type) || code.startsWith('Arrow')
  }
  return target.isContentEditable || /^(SELECT|TEXTAREA)$/.test(target.tagName)
}

const hasModifier = (event: KeyboardEvent) => event.metaKey || event.ctrlKey || event.altKey

/**
 * WASD and arrows; keys pressed inside form fields (the height slider) are left alone, and so
 * are shortcuts (Cmd+A, Ctrl+S…). On macOS no keyup arrives for a key while Cmd is held, so a
 * modifier going down releases every key at once instead of leaving one stuck.
 */
export function createKeyboard(target: Window = window) {
  const pressed = new Set<string>()
  const held = (codes: readonly string[]) => (codes.some((code) => pressed.has(code)) ? 1 : 0)

  const onKeyDown = (event: KeyboardEvent) => {
    if (hasModifier(event)) {
      pressed.clear()
      return
    }
    if (belongsToControl(event.target, event.code) || !BOUND_CODES.has(event.code)) return
    event.preventDefault()
    pressed.add(event.code)
  }
  const onKeyUp = (event: KeyboardEvent) => pressed.delete(event.code)
  const onBlur = () => pressed.clear()

  target.addEventListener('keydown', onKeyDown)
  target.addEventListener('keyup', onKeyUp)
  target.addEventListener('blur', onBlur)

  return {
    intent: (): MoveIntent => ({
      forward: held(BINDINGS.forward) - held(BINDINGS.back),
      strafe: held(BINDINGS.right) - held(BINDINGS.left),
      jump: held(BINDINGS.jump) === 1,
    }),
    dispose() {
      target.removeEventListener('keydown', onKeyDown)
      target.removeEventListener('keyup', onKeyUp)
      target.removeEventListener('blur', onBlur)
    },
  }
}

const STILL: MoveIntent = { forward: 0, strafe: 0 }

/** Near the centre the stick does nothing, so a resting thumb does not walk the character. */
const STICK_DEAD_ZONE = 0.15

const clampUnit = (value: number) => Math.min(1, Math.max(-1, value))

/**
 * The on-screen stick of a touch screen. The knob's offset from the centre, as a share of the
 * radius, is the move: up is forward, right is a step to the right, and a half push walks at
 * half speed. The keyboard and the stick add up, so either one works on any device.
 */
export function createStick() {
  let intent = STILL
  let jumping = false

  return {
    intent: (): MoveIntent => (jumping ? { ...intent, jump: true } : intent),
    /** The jump button next to the stick, pressed or let go. */
    jump(pressed: boolean) {
      jumping = pressed
    },
    /**
     * The knob dragged by `dx`, `dy` pixels from the centre (y grows downwards) on a stick of
     * `radius` pixels; returns where the knob is drawn, kept inside the stick.
     */
    move(dx: number, dy: number, radius: number): { x: number; y: number } {
      const length = Math.hypot(dx, dy)
      const scale = length > radius ? radius / length : 1
      const x = dx * scale
      const y = dy * scale
      // `|| 0` keeps a minus zero out of the intent when the knob sits on an axis.
      intent =
        length < radius * STICK_DEAD_ZONE
          ? STILL
          : { forward: -y / radius || 0, strafe: x / radius || 0 }
      return { x, y }
    },
    release() {
      intent = STILL
    },
  }
}

export type Stick = ReturnType<typeof createStick>

/** The keyboard and the stick together, never faster than one of them pushed to the end. */
export const combineIntents = (a: MoveIntent, b: MoveIntent): MoveIntent => ({
  forward: clampUnit(a.forward + b.forward),
  strafe: clampUnit(a.strafe + b.strafe),
  jump: Boolean(a.jump || b.jump),
})

const ORBIT_SPEED = 0.005
const PITCH_MIN = 0.2
const PITCH_MAX = 1.2

/** Drag to orbit the third-person camera around the character. */
export function createOrbit(element: HTMLElement) {
  const angles = { yaw: 0.6, pitch: 0.7 }
  let last: { x: number; y: number } | null = null

  const onPointerDown = (event: PointerEvent) => {
    last = { x: event.clientX, y: event.clientY }
    element.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent) => {
    if (!last) return
    angles.yaw -= (event.clientX - last.x) * ORBIT_SPEED
    angles.pitch = Math.min(
      PITCH_MAX,
      Math.max(PITCH_MIN, angles.pitch + (event.clientY - last.y) * ORBIT_SPEED),
    )
    last = { x: event.clientX, y: event.clientY }
  }
  const onPointerUp = () => {
    last = null
  }

  element.addEventListener('pointerdown', onPointerDown)
  element.addEventListener('pointermove', onPointerMove)
  element.addEventListener('pointerup', onPointerUp)
  element.addEventListener('pointercancel', onPointerUp)

  return {
    angles: angles as Readonly<typeof angles>,
    dispose() {
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointermove', onPointerMove)
      element.removeEventListener('pointerup', onPointerUp)
      element.removeEventListener('pointercancel', onPointerUp)
    },
  }
}
