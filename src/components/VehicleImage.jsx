import { useState } from 'react'

// The built-in catalogue uses an original graphic. Resolved photographs are optional.
export default function VehicleImage({car}) {
  const url = car?.media?.thumbnail ?? car?.thumbnail
  const [failed, setFailed] = useState(null)
  if (url && failed !== url) return <img loading="lazy" className="vehicle-image" src={url} onError={() => setFailed(url)} alt={car.make + ' ' + car.model} />
  return <div className="vehicle-study" role="img" aria-label="Concept silhouette">
    <div className="coupe-profile" style={{'--body-paint': car?.options.paint[1]?.hex ?? '#bbbbbb'}}><i/><i/></div>
  </div>
}
