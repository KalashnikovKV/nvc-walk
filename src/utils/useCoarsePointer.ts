import { useSyncExternalStore } from 'react'

/** The main pointer is a finger: a phone or a tablet, where there is no keyboard to walk with. */
const COARSE = '(pointer: coarse)'

function subscribe(onChange: () => void) {
  const query = window.matchMedia(COARSE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const isCoarse = () => window.matchMedia(COARSE).matches

/** Whether the user points with a finger; follows a change, such as a tablet getting a keyboard. */
export function useCoarsePointer(): boolean {
  return useSyncExternalStore(subscribe, isCoarse)
}
