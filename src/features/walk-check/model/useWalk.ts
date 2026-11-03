import { useEffect, useRef, useState, type RefObject } from 'react'
import { createWalk, type Walk, type WalkSource } from './engine/createWalk'
import type { WalkCheck } from './walkCheck'

export type WalkState =
  | { status: 'loading' }
  | { status: 'ready'; check: WalkCheck | null }
  | { status: 'error' }

/**
 * Runs the walk on the canvas for one map. Height changes resize the character in place;
 * a new map (or unmount) tears the scene down.
 */
export function useWalk(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  source: WalkSource | null,
  heightM: number,
): WalkState {
  const [state, setState] = useState<WalkState>({ status: 'loading' })
  const walkRef = useRef<Walk | null>(null)
  const heightRef = useRef(heightM)
  const mapUrl = source?.mapUrl
  const collisionUrl = source?.collisionUrl

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !mapUrl || !collisionUrl) return
    const controller = new AbortController()
    setState({ status: 'loading' })

    createWalk(
      canvas,
      { mapUrl, collisionUrl },
      {
        heightM: heightRef.current,
        signal: controller.signal,
        onCheck: (check) => setState({ status: 'ready', check }),
      },
    ).then(
      (walk) => {
        if (controller.signal.aborted) {
          walk.dispose()
          return
        }
        walkRef.current = walk
        setState({ status: 'ready', check: null })
      },
      () => {
        if (!controller.signal.aborted) setState({ status: 'error' })
      },
    )

    return () => {
      controller.abort()
      walkRef.current?.dispose()
      walkRef.current = null
    }
  }, [canvasRef, mapUrl, collisionUrl])

  useEffect(() => {
    heightRef.current = heightM
    walkRef.current?.setHeight(heightM)
  }, [heightM])

  return state
}
