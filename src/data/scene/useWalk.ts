import { useEffect, useRef, useState, type RefObject } from 'react'
import { logger } from '@/utils'
import { WalkStatus, type WalkSource, type WalkState } from '../types'
import { createWalk, type Walk } from './createWalk'
import type { Stick } from './input'

/**
 * Runs the walk on the canvas for one map. Height changes resize the character in place;
 * a new map (or unmount) tears the scene down. `stick` is the on-screen stick of a touch screen.
 */
export function useWalk(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  source: WalkSource,
  heightM: number,
  stick: Stick,
): WalkState {
  const [state, setState] = useState<WalkState>({ status: WalkStatus.Loading })
  const walkRef = useRef<Walk | null>(null)
  const heightRef = useRef(heightM)
  const { mapUrl, collisionUrl } = source

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const controller = new AbortController()
    const createdWith = heightRef.current
    setState({ status: WalkStatus.Loading })

    createWalk(
      canvas,
      { mapUrl, collisionUrl },
      {
        heightM: createdWith,
        signal: controller.signal,
        stick,
        onProgress: (progress) => setState({ status: WalkStatus.Ready, progress }),
      },
    ).then(
      (walk) => {
        if (controller.signal.aborted) {
          walk.dispose()
          return
        }
        walkRef.current = walk
        // The slider moved while the map was loading.
        if (heightRef.current !== createdWith) walk.setHeight(heightRef.current)
        setState({ status: WalkStatus.Ready, progress: null })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        logger.error('The walk did not load', error)
        setState({ status: WalkStatus.Error })
      },
    )

    return () => {
      controller.abort()
      walkRef.current?.dispose()
      walkRef.current = null
    }
  }, [canvasRef, mapUrl, collisionUrl, stick])

  useEffect(() => {
    heightRef.current = heightM
    walkRef.current?.setHeight(heightM)
  }, [heightM])

  return state
}
