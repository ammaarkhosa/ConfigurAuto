import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useCarsCatalog } from '../context/CarsContext'
import { useCatalogueFile } from '../components/useCatalogueFile'
import DriveMap from '../components/DriveMap'
import PlaceSearch from '../components/PlaceSearch'
import CourseLibrary, { exportCourse } from '../components/CourseLibrary'
import { maxPoints, readCourseDraft, storeCourseDraft, validPoint } from '../utils/courseLibrary'
import { readGarage } from '../utils/garage'
import { getEffectiveSpecs } from '../utils/effectiveSpecs'
import { getSelectionConflicts } from '../utils/optionCompatibility'
import { worldSelection } from '../utils/worldCatalogue'
import { personalVehicle } from '../utils/personalVehicle'
import { courseDistances, positionOnCourse, lapState, lapDuration } from '../utils/drive'

const empty=[]
function driveTime(seconds){
  const whole=Math.floor(seconds)
  return Math.floor(whole/60)+'m '+String(whole%60).padStart(2,'0')+'s'
}
function Course({vehicle,draft,setDraft}) {
  const file=useCatalogueFile('/courses/circuits.geojson')
  const {course,points:custom}=draft
  const [view,setView]=useState(()=>course==='custom' && custom.length ? {bounds:custom} : null)
  const [clock,setClock]=useState(0),[playing,setPlaying]=useState(false),[rate,setRate]=useState(10)
  const [coords,setCoords]=useState(''),[error,setError]=useState('')
  const tracks=file.data?.features || empty
  const selected=tracks.find(t=>t.properties.id===(course || tracks[0]?.properties.id))
  const points=useMemo(()=>selected ? selected.geometry.coordinates.map(([lon,lat])=>[lat,lon]) : custom,[selected,custom])
  const ends=useMemo(()=>courseDistances(points),[points]), length=ends.at(-1)
  const acceleration=vehicle.acceleration || 2, cruise=Math.min(vehicle.top || 100,100)
  const duration=lapDuration(length,acceleration,cruise)
  const state=lapState(clock,acceleration,cruise,length)
  const running=playing && !state.finished
  useEffect(()=>{if(selected) setView({bounds:selected.geometry.coordinates.map(([x,y])=>[y,x])})},[selected])
  useEffect(()=>{
    if(!playing || state.finished) return
    let last=performance.now()
    const timer=setInterval(()=>{const now=performance.now();const dt=(now-last)/1000;last=now;setClock(t=>t+dt*rate)},80)
    return ()=>clearInterval(timer)
  },[playing,state.finished,rate])
  function reset(){setPlaying(false);setClock(0)}
  function changeDraft(changes){setDraft(prev=>({...prev,...changes}))}
  function add(point){
    if(course!=='custom'||running)return
    if(!validPoint(point)||custom.length>=maxPoints){setError('Use up to 10,000 points between latitudes −85 and 85.');return}
    reset();changeDraft({points:[...custom,point]});setError('')
  }
  function loadCustom(changes){
    reset();setError('');setCoords('');changeDraft(changes);setView({bounds:changes.points})
  }
  function locate(){
    const pair=coords.split(',').map(s=>s.trim())
    const [lat,lon]=pair.map(Number)
    if(pair.length!==2 || pair.some(s=>!s) || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>85 || Math.abs(lon)>180){setError('Enter latitude (−85 to 85) and longitude (−180 to 180), separated by a comma.');return}
    add([lat,lon]); setView({center:[lat,lon],zoom:14});setCoords('')
  }
  const pin=positionOnCourse(points,ends,state.distance)
  return <section><div className="toolbar"><label>Course<select aria-label="Course" value={course || tracks[0]?.properties.id || ''} onChange={e=>{reset();setError('');changeDraft({course:e.target.value});if(e.target.value==='custom'&&custom.length)setView({bounds:custom})}}>
    {tracks.map(t=><option key={t.properties.id} value={t.properties.id}>{t.properties.Name} · {t.properties.Location}</option>)}<option value="custom">Draw a course anywhere</option></select></label>
    <label>Playback speed<select value={rate} onChange={e=>setRate(Number(e.target.value))}>{[1,5,10,30].map(n=><option key={n} value={n}>{n}×</option>)}</select></label></div>
    {file.error && <p role="status">Circuit list unavailable. <button onClick={file.retry}>Retry</button></p>}
    {course==='custom' && <div className="panel"><PlaceSearch onSelect={center=>setView({center,zoom:12})}/><p>Click points on the map, or enter coordinates in driving order. Segments connect each point directly.</p><div className="toolbar"><label>Latitude, longitude<input value={coords} placeholder="35.37, 138.93" onChange={e=>setCoords(e.target.value)}/></label>
    <button disabled={running} onClick={locate}>Add coordinates</button><button disabled={running||!custom.length} onClick={()=>{reset();changeDraft({points:custom.slice(0,-1)})}}>Undo last point</button><button disabled={running||!custom.length} onClick={()=>{reset();changeDraft({points:[],savedId:'',name:''})}}>Clear course</button></div>
    <CourseLibrary draft={draft} onChange={changeDraft} onLoad={loadCustom} running={running} canSave={length>=1}/></div>}
    {error && <p role="alert">{error}</p>}
    <DriveMap points={points} position={pin} view={view} onPick={add}/>
    <div className="actions"><button disabled={length<1} onClick={()=>{if(state.finished){setClock(0);setPlaying(true)}else setPlaying(!playing)}}>{playing&&!state.finished?'Pause drive':clock>0&&!state.finished?'Resume drive':state.finished&&length?'Replay drive':'Start drive'}</button><button onClick={reset}>Reset drive</button>
    {length>=1 && <button onClick={()=>exportCourse(selected?.properties.Name || draft.name || 'Custom course',points)}>Export GPX</button>}
    {pin && <a target="_blank" rel="noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(pin.join(','))}>Open position in Google Maps</a>}</div>
    <p>{(state.distance/1000).toFixed(2)} / {(length/1000).toFixed(2)} km · {Math.round(state.finished?0:state.speed)} km/h</p>
    {length>=1 && <><progress aria-label="Course progress" max={length} value={state.distance}/><p>Simulated time {driveTime(Math.min(clock,duration))} · Estimated total {driveTime(duration)}</p></>}
    <p role="status">{length>0 && state.finished?'Course complete':playing?'Driving':clock?'Paused':'Ready'}</p>
    <p className="caption">Simulated acceleration to a 100 km/h cruise, capped by the listed top speed. {vehicle.acceleration ? (vehicle.personal?'Acceleration uses the owner-supplied sprint time.':'Acceleration uses the selected powertrain’s listed sprint time.') : 'Sprint time unlisted. Simulation uses 2 m/s².'} Course geometry by <a href="https://github.com/bacinger/f1-circuits">Tomislav Bacinger</a>.</p></section>
}

export default function Drive() {
  const {cars}=useCarsCatalog(), [params,setParams]=useSearchParams()
  const [draft,setDraft]=useState(readCourseDraft)
  const [storageWarning,setStorageWarning]=useState(false)
  useEffect(()=>{try{storeCourseDraft(draft);setStorageWarning(false)}catch{setStorageWarning(true)}},[draft])
  const [builds]=useState(()=>{try{return readGarage()}catch{return []}})
  const choice=params.get('car') || cars[0]?.id
  const build=builds.find(b=>'garage-'+b.id===choice), id=build?.carId || choice
  const world=id?.startsWith('world-')
  const index=useCatalogueFile(world ? '/world/index.json' : null)
  const model=index.data?.find(m=>'world-'+m.id===id)
  const group=useCatalogueFile(model ? '/world/'+model.group+'.json' : null)
  const stock=cars.find(c=>c.id===id)
  let vehicle,error
  if(world && model && group.data){
    try{
      const selection=new URLSearchParams(build?.selectedOptions || params)
      selection.delete('car')
      const {spec,year}=worldSelection(model,group.data[model.id] || [],selection)
      vehicle={name:[year,model.make,model.model,spec?.engine].filter(Boolean).join(' '),top:spec?.top,acceleration:spec?.acceleration>0 ? (100/3.6)/spec.acceleration : null}
    }catch(e){error=e.message}
  }else if(id==='personal'){
    try{
      const fields=personalVehicle(build?.selectedOptions || Object.fromEntries([...params].filter(([key])=>key!=='car')))
      vehicle={name:[fields.year,fields.make,fields.model,fields.engine].filter(Boolean).join(' '),top:Number(fields.top),acceleration:fields.sprint ? (100/3.6)/Number(fields.sprint) : null,personal:true}
    }catch(e){error=e.message}
  }else if(stock){
    const selection=build?.selectedOptions || Object.fromEntries([...params].filter(([key])=>key!=='car'))
    if(getSelectionConflicts(stock,selection).length) error='This build contains incompatible options.'
    else {const specs=getEffectiveSpecs(stock,selection)
      vehicle={name:stock.make+' '+stock.model,top:specs.topSpeed*1.609344,acceleration:specs.zeroToSixty>0 ? 26.8224/specs.zeroToSixty : null}}
  }
  const pending=world && (!index.data || (model && !group.data))
  return <div className="workshop"><header><h1>Test drive</h1></header><div className="toolbar"><label>Test vehicle<select value={choice} onChange={e=>setParams({car:e.target.value})}>
    {world && !build && <option value={id}>{model ? model.make+' '+model.model : 'Catalogue vehicle'}</option>}
    {id==='personal' && !build && <option value={id}>{vehicle?.name || 'Personal vehicle'}</option>}
    {cars.map(c=><option key={c.id} value={c.id}>{c.make} {c.model}</option>)}
    {builds.map(b=><option key={b.id} value={'garage-'+b.id}>{b.name || cars.find(c=>c.id===b.carId)?.model || b.carId} · Garage</option>)}</select></label><Link to="/catalogue">Choose from world catalogue</Link></div>
    {storageWarning && <p role="status">Browser session storage is unavailable. Export the course before leaving this page.</p>}
    {vehicle ? <><h2>{vehicle.name}</h2><Course key={params.toString()} vehicle={vehicle} draft={draft} setDraft={setDraft}/></> : pending && !(index.error||group.error) ? <p>Loading vehicle…</p> : <p role="alert">{error || 'Vehicle data unavailable.'} {(index.error||group.error) && <button onClick={(index.error?index:group).retry}>Retry</button>}</p>}</div>
}
