import { useState } from 'react'
import { useCatalogueFile } from './useCatalogueFile'

export default function PlaceSearch({onSelect}) {
  const file=useCatalogueFile('/courses/places.json')
  const [query,setQuery]=useState('')
  const term=query.trim().toLowerCase()
  const matches=term.length>=2 && file.data ? file.data.filter(([name])=>name.toLowerCase().includes(term)).slice(0,8) : []
  return <div><label>Find a city or region <input type="search" value={query} placeholder="City, region or country" onChange={e=>setQuery(e.target.value)}/></label>
    {file.error && <button onClick={file.retry}>Retry place search</button>}
    {matches.length>0 && <ul aria-label="Matching places">{matches.map(([name,lat,lon])=><li key={name+lat+lon}><button onClick={()=>{onSelect([lat,lon]);setQuery('')}}>{name}</button></li>)}</ul>}
    {term.length>=2 && file.data && !matches.length && <p>No listed places match. Choose a map point or enter coordinates.</p>}</div>
}
