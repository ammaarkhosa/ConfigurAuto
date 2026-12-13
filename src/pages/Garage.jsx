import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCarsCatalog } from '../context/CarsContext'
import { buildShareUrl } from '../utils/buildShare'
import { duplicateBuild, forgetBuild, readGarage, renameBuild } from '../utils/garage'
import { computeConfiguredPrice } from '../utils/optionCompatibility'
import VehicleImage from '../components/VehicleImage'
import { worldPath } from '../utils/worldCatalogue'

const money = value => value.toLocaleString('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0})

function SavedCard({build, car, refresh}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(build.name)
  const [message, setMessage] = useState('')
  const title = build.name || (car ? car.make + ' ' + car.model : build.carId)
  const world = build.carId.startsWith('world-')
  const personal = build.carId === 'personal'
  const link = personal ? location.origin+'/personal-vehicle?'+new URLSearchParams(build.selectedOptions) : world ? location.origin + worldPath(build.carId,build.selectedOptions) : buildShareUrl(build.carId, build.selectedOptions)
  function change(action) {
    try { action(); refresh(); setEditing(false) }
    catch { setMessage('Browser storage is unavailable.') }
  }
  return <article className="panel">
    <h3>{title}</h3>
    <p>{personal ? 'Owner-supplied vehicle' : world ? 'World catalogue build' : car ? money(computeConfiguredPrice(car, build.selectedOptions)) : 'Vehicle unavailable'} · {build.serverId ? 'Server copy saved' : 'On this device'}</p>
    <div className="actions">
      {(car || world || personal) && <><Link to={new URL(link).pathname + new URL(link).search} state={world||personal ? {garageId:build.id} : null}>Open / Edit</Link><Link to={'/drive?car=garage-'+encodeURIComponent(build.id)}>Drive build</Link></>}
      <button onClick={async () => { const url = build.serverId ? location.origin + '/build/' + build.serverId : link
        try { await navigator.clipboard.writeText(url); setMessage('Link copied.') } catch { setMessage(url) } }}>Share</button>
      <button onClick={() => setEditing(!editing)}>Rename</button>
      <button onClick={() => change(() => duplicateBuild(build,title))}>Duplicate</button>
      <button onClick={() => change(() => forgetBuild(build.id))}>Remove from garage</button>
    </div>
    {editing && <form onSubmit={event => {event.preventDefault(); change(() => renameBuild(build.id, name))}}>
      <label>Build name <input value={name} maxLength={80} required onChange={e=>setName(e.target.value)} /></label> <button>Save name</button>
    </form>}
    {message && <p role="status" className="break-all">{message}</p>}
  </article>
}

export default function Garage() {
  const { cars, loading, source, reloadCatalog } = useCarsCatalog()
  const [query, setQuery] = useState('')
  const [make, setMake] = useState('')
  const [sort, setSort] = useState('name')
  const [builds, setBuilds] = useState([])
  const [storageError, setStorageError] = useState(false)
  function refresh() {
    try { setBuilds(readGarage()); setStorageError(false) } catch { setStorageError(true) }
  }
  useEffect(() => {refresh(); window.addEventListener('storage', refresh); return () => window.removeEventListener('storage', refresh)}, [])
  const filtered = cars.filter(car => (!make || make === car.make) &&
    [car.make,car.model,car.year,car.bodyStyle].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b) => sort === 'price' ? a.basePrice-b.basePrice : sort === 'power' ? b.specs.horsepower-a.specs.horsepower : a.make.localeCompare(b.make))
  return <div className="workshop">
    <header><h1>Garage</h1></header>
    <section className="panel"><h2>World catalogue</h2><p>Browse international models, choose a powertrain and save vehicles to this garage.</p><div className="actions"><Link to="/catalogue">Explore all makes</Link></div></section>
    <section><h2>Featured configurators</h2>
      <div className="toolbar">
        <label>Search vehicles<input type="search" value={query} placeholder="Make, model or year" onChange={e=>setQuery(e.target.value)}/></label>
        <label>Make<select aria-label="Make" value={make} onChange={e=>setMake(e.target.value)}><option value="">All makes</option>{[...new Set(cars.map(c=>c.make))].sort().map(m=><option key={m}>{m}</option>)}</select></label>
        <label>Sort by<select aria-label="Sort by" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Make</option><option value="price">Lowest price</option><option value="power">Highest output</option></select></label>
      </div>
      {loading && <p role="status">Loading catalogue…</p>}
      {source === 'static-fallback' && <p role="status">API unavailable. Showing the included catalogue. <button onClick={reloadCatalog}>Retry</button></p>}
      {source === 'static' && <p className="caption">Included catalogue · illustrative US specifications and prices</p>}
      <div className="vehicle-grid">{filtered.map(car=><Link className="vehicle-card" key={car.id} to={'/car/'+car.id}>
        <VehicleImage car={car}/><div><small>{car.year} · {car.bodyStyle}</small><h3>{car.make} {car.model}</h3>
        <p>{car.specs.horsepower} hp · {car.specs.drivetrain}</p><strong>{money(car.basePrice)}</strong></div>
      </Link>)}</div>
      {!filtered.length && <p>No featured vehicles match these filters. <Link to={'/catalogue?'+new URLSearchParams({q:query,make})}>Search the world catalogue</Link></p>}
    <p className="caption mt-3">Representative model-generation photos · <a className="underline" href="/photos/CREDITS.txt">Photo credits</a></p></section>
    <section><h2>Your builds</h2>{storageError ? <p>Browser storage is unavailable.</p> : !builds.length && <p>Save a configuration to keep it in this browser.</p>}
    <div className="vehicle-grid">{builds.map(build=><SavedCard key={build.id} build={build} car={cars.find(c=>c.id===build.carId)} refresh={refresh}/>)}</div></section>
  </div>
}
