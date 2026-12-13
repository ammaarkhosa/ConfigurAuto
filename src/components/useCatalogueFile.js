import { useEffect, useState } from 'react'
import { loadCatalogueFile } from '../utils/worldCatalogue'

export function useCatalogueFile(path) {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    if (path) loadCatalogueFile(path).then(data => {
      if (active) setResult({path, data})
    }, () => { if (active) setResult({path, error:true}) })
    return () => { active = false }
  }, [path, attempt])
  return {...(result?.path === path ? result : {}), retry:() => {
    setResult(null)
    setAttempt(value => value + 1)
  }}
}
