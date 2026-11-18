import { useEffect, useRef, useState, type RefObject } from 'react'
import { logger } from '@/utils'
import { WalkStatus, type WalkSource, type WalkState } from '../types'
import { createWalk, type Walk } from './createWalk'

/**
 * Runs the walk on the canvas for one map. Height changes resize the character in place;
 * a new map (or unmount) tears the scene down.
 */
export function useWalk(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  source: WalkSource | null,
  heightM: number,
): WalkState {
  const [state, setState] = useState<WalkState>({ status: WalkStatus.Loading })
  const walkRef = useRef<Walk | null>(null)
  const heightRef = useRef(heightM)
  const mapUrl = source?.mapUrl
  const collisionUrl = source?.collisionUrl

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !mapUrl || !collisionUrl) return
    const controller = new AbortController()
    setState({ status: WalkStatus.Loading })

    createWalk(
      canvas,
      { mapUrl, collisionUrl },
      {
        heightM: heightRef.current,
        signal: controller.signal,
        onProgress: (progress) => setState({ status: WalkStatus.Ready, progress }),
      },
    ).then(
      (walk) => {
        if (controller.signal.aborted) {
          walk.dispose()
          return
        }
        walkRef.current = walk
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
  }, [canvasRef, mapUrl, collisionUrl])

  useEffect(() => {
    heightRef.current = heightM
    walkRef.current?.setHeight(heightM)
  }, [heightM])

  return state
}
