import { afterEach, describe, expect, it } from 'vitest'
import { createKeyboard, createOrbit } from '@/data/scene/input'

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
    expect(keyboard.intent()).toEqual({ forward: 1, strafe: 1 })

    key('keyup', 'KeyW')
    key('keydown', 'KeyS')
    key('keydown', 'KeyA')
    expect(keyboard.intent()).toEqual({ forward: -1, strafe: 0 })
  })

  it('leaves other keys and keys typed into a field alone', () => {
    keyboard = createKeyboard()
    const slider = document.body.appendChild(document.createElement('input'))

    expect(key('keydown', 'Space').defaultPrevented).toBe(false)
    expect(key('keydown', 'ArrowLeft', slider).defaultPrevented).toBe(false)
    expect(keyboard.intent()).toEqual({ forward: 0, strafe: 0 })
  })

  it('leaves shortcuts to the browser, and lets go of every key when a modifier goes down', () => {
    keyboard = createKeyboard()

    for (const modifier of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      expect(key('keydown', 'KeyA', window, modifier).defaultPrevented).toBe(false)
      expect(keyboard.intent()).toEqual({ forward: 0, strafe: 0 })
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
