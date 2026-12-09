import { afterEach, describe, expect, it } from 'vitest'
import { combineIntents, createKeyboard, createOrbit, createStick } from '@/data/scene/input'

const key = (
  type: 'keydown' | 'keyup',
  code: string,
  target: EventTarget = window,
  modifiers: KeyboardEventInit = {},
) => {
  const event = new KeyboardEvent(type, { code, bubbles: true, cancelable: true, ...modifiers })
  target.dispatchEvent(event)
  return event
}

describe('createKeyboard', () => {
  let keyboard: ReturnType<typeof createKeyboard>

  afterEach(() => {
    keyboard.dispose()
    document.body.replaceChildren()
  })

  it('turns W A S D and the arrows into a move, and keeps the page from scrolling', () => {
    keyboard = createKeyboard()

    expect(key('keydown', 'KeyW').defaultPrevented).toBe(true)
    key('keydown', 'ArrowRight')
    expect(keyboard.intent()).toEqual({ forward: 1, strafe: 1, jump: false })

    key('keyup', 'KeyW')
    key('keydown', 'KeyS')
    key('keydown', 'KeyA')
    expect(keyboard.intent()).toEqual({ forward: -1, strafe: 0, jump: false })
  })

  it('jumps with Space and keeps the page from scrolling, but leaves Space to a focused button', () => {
    keyboard = createKeyboard()

    expect(key('keydown', 'Space').defaultPrevented).toBe(true)
    expect(keyboard.intent().jump).toBe(true)
    key('keyup', 'Space')
    expect(keyboard.intent().jump).toBe(false)

    const button = document.body.appendChild(document.createElement('button'))
    expect(key('keydown', 'Space', button).defaultPrevented).toBe(false)
    expect(keyboard.intent().jump).toBe(false)
  })

  it('leaves other keys and keys typed into a field alone', () => {
    keyboard = createKeyboard()
    const slider = document.body.appendChild(document.createElement('input'))

    expect(key('keydown', 'KeyQ').defaultPrevented).toBe(false)
    expect(key('keydown', 'ArrowLeft', slider).defaultPrevented).toBe(false)
    expect(keyboard.intent()).toEqual({ forward: 0, strafe: 0, jump: false })
  })

  it('walks with W A S D after the height slider was used, and leaves it its arrows', () => {
    keyboard = createKeyboard()
    const range = document.body.appendChild(document.createElement('input'))
    range.type = 'range'

    expect(key('keydown', 'ArrowUp', range).defaultPrevented).toBe(false)
    expect(keyboard.intent()).toEqual({ forward: 0, strafe: 0, jump: false })
    expect(key('keydown', 'KeyW', range).defaultPrevented).toBe(true)
    expect(keyboard.intent()).toEqual({ forward: 1, strafe: 0, jump: false })
    const notes = document.body.appendChild(document.createElement('textarea'))
    expect(key('keydown', 'KeyD', notes).defaultPrevented).toBe(false)
  })

  it('leaves shortcuts to the browser, and lets go of every key when a modifier goes down', () => {
    keyboard = createKeyboard()

    for (const modifier of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      expect(key('keydown', 'KeyA', window, modifier).defaultPrevented).toBe(false)
      expect(keyboard.intent()).toEqual({ forward: 0, strafe: 0, jump: false })
    }

    // No keyup comes for W while Cmd is held on macOS: pressing Cmd must not leave W stuck.
    key('keydown', 'KeyW')
    expect(keyboard.intent().forward).toBe(1)
    key('keydown', 'MetaLeft', window, { metaKey: true })
    expect(keyboard.intent().forward).toBe(0)
  })

  it('stops moving when the window loses focus, and listens no more once disposed', () => {
    keyboard = createKeyboard()
    key('keydown', 'KeyW')
    window.dispatchEvent(new Event('blur'))
    expect(keyboard.intent().forward).toBe(0)

    keyboard.dispose()
    key('keydown', 'KeyW')
    expect(keyboard.intent().forward).toBe(0)
  })
})

describe('createOrbit', () => {
  const pointer = (type: string, x: number, y: number) =>
    Object.assign(new Event(type), { clientX: x, clientY: y, pointerId: 1 })

  it('turns a drag into yaw and a pitch kept above the floor and below the top', () => {
    const element = document.createElement('canvas')
    const captured: number[] = []
    element.setPointerCapture = (id) => void captured.push(id)
    const orbit = createOrbit(element)
    const start = { ...orbit.angles }

    element.dispatchEvent(pointer('pointermove', 50, 50))
    expect(orbit.angles).toEqual(start)

    element.dispatchEvent(pointer('pointerdown', 0, 0))
    element.dispatchEvent(pointer('pointermove', 100, 20))
    expect(captured).toEqual([1])
    expect(orbit.angles.yaw).toBeCloseTo(start.yaw - 0.5)
    expect(orbit.angles.pitch).toBeCloseTo(start.pitch + 0.1)

    element.dispatchEvent(pointer('pointermove', 100, 5000))
    expect(orbit.angles.pitch).toBe(1.2)
    element.dispatchEvent(pointer('pointermove', 100, -5000))
    expect(orbit.angles.pitch).toBe(0.2)

    element.dispatchEvent(pointer('pointerup', 0, 0))
    element.dispatchEvent(pointer('pointermove', 900, 0))
    expect(orbit.angles.yaw).toBeCloseTo(start.yaw - 0.5)

    orbit.dispose()
    element.dispatchEvent(pointer('pointerdown', 0, 0))
    element.dispatchEvent(pointer('pointermove', 100, 0))
    expect(orbit.angles.yaw).toBeCloseTo(start.yaw - 0.5)
  })
})

describe('createStick', () => {
  it('walks where the knob is pushed, as fast as it is pushed', () => {
    const stick = createStick()
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })

    // Up is forward and right is right; half way out is half speed.
    expect(stick.move(0, -50, 50)).toEqual({ x: 0, y: -50 })
    expect(stick.intent()).toEqual({ forward: 1, strafe: 0 })
    stick.move(25, 0, 50)
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0.5 })
  })

  it('keeps the knob inside the ring and the move within one step', () => {
    const stick = createStick()

    const knob = stick.move(300, 400, 50)
    expect(knob.x).toBeCloseTo(30)
    expect(knob.y).toBeCloseTo(40)
    expect(stick.intent().forward).toBeCloseTo(-0.8)
    expect(stick.intent().strafe).toBeCloseTo(0.6)
  })

  it('ignores a thumb resting near the centre, and stops when let go', () => {
    const stick = createStick()

    expect(stick.move(3, -4, 50)).toEqual({ x: 3, y: -4 })
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })

    stick.move(0, 50, 50)
    expect(stick.intent()).toEqual({ forward: -1, strafe: 0 })
    stick.release()
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })
  })

  it('holds the jump button apart from the knob', () => {
    const stick = createStick()
    stick.move(0, -50, 50)
    stick.jump(true)
    expect(stick.intent()).toEqual({ forward: 1, strafe: 0, jump: true })

    // Letting go of the knob does not let go of the jump button, and the other way round.
    stick.release()
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0, jump: true })
    stick.jump(false)
    expect(stick.intent()).toEqual({ forward: 0, strafe: 0 })
  })
})

describe('combineIntents', () => {
  it('adds the keyboard and the stick, and never goes faster than a full push', () => {
    expect(combineIntents({ forward: 1, strafe: 0 }, { forward: 0.5, strafe: -0.5 })).toEqual({
      forward: 1,
      strafe: -0.5,
      jump: false,
    })
    expect(
      combineIntents({ forward: -1, strafe: -1 }, { forward: -1, strafe: 0.25, jump: true }),
    ).toEqual({ forward: -1, strafe: -0.75, jump: true })
  })
})
