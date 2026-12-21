'use client'

import { useEffect, useState } from 'react'
import { DATA_CHANGE_EVENT } from '@/lib/data/storage'

/** Re-renders the caller whenever repositories write to local storage. */
export function useDataVersion(): number {
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const handler = () => setVersion((value) => value + 1)
    window.addEventListener(DATA_CHANGE_EVENT, handler)
    return () => window.removeEventListener(DATA_CHANGE_EVENT, handler)
  }, [])

  return version
}
