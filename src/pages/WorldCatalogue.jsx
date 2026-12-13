import { useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { useCatalogueFile } from '../components/useCatalogueFile'
import { fits, parts, worldPath, worldSelection, yearLimits } from '../utils/worldCatalogue'
import { rememberBuild, updateLocalBuild } from '../utils/garage'
import GarageDonor from '../components/GarageDonor'

function Loading({file}) {
  return <p role="status">{file.error ? <>Catalogue could not load. <button onClick={file.retry}>Retry</button></> : 'Loading catalogue…'}</p>
}

function searchable(text) {
  return text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu,'')
}

function Browse({models}) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || '', make = params.get('make') || ''
  const makes = [...new Set(models.map(item => item.make))].sort()
  const words = query.trim().split(/\s+/).map(searchable)
  const results = models.filter(m => {
    const name=searchable(m.make+' '+m.model)
    return (!make || m.make===make) && words.every(w=>name.includes(w))
  })
  const pages = Math.max(1, Math.ceil(results.length/24))
  const page = Math.min(pages, Math.max(1, parseInt(params.get('page'),10) || 1))
  function change(key,value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key,value); else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next,{replace:true})
  }
  return <><header><h1>World catalogue</h1><p>{models.length.toLocaleString()} nameplates across {makes.length} makes. Choose a model to explore its powertrains and build your garage.</p></header>
    <div className="toolbar"><label>Find a model<input type="search" value={query} onChange={e=>change('q',e.target.value)} placeholder="e.g. Toyota GR 86"/></label>
    <label>Manufacturer<select value={make} onChange={e=>change('make',e.target.value)}><option value="">All manufacturers</option>{makes.map(m=><option key={m}>{m}</option>)}</select></label></div>
    <p role="status">{results.length.toLocaleString()} matching models · Page {page} of {pages}</p>
    <div className="actions"><Link to="/personal-vehicle">Add an unlisted vehicle</Link></div>
    <div className="vehicle-grid">{results.slice((page-1)*24,page*24).map(m=><Link className="panel catalogue-card" key={m.id} to={worldPath(m.id)} state={{catalogueQuery:params.toString()}}><small>{m.make}</small><h2>{m.model}</h2><p>{m.start || 'Year unlisted'}{m.end ? '–'+m.end : ''} · {m.count} powertrains</p></Link>)}</div>
    <div className="actions"><button disabled={page===1} onClick={()=>change('page',page-1)}>Previous</button><button disabled={page===pages} onClick={()=>change('page',page+1)}>Next</button></div>
    <p className="caption">Vehicle data adapted from <a href="https://github.com/gor3a/vehicle-makes-models">vehicle-makes-models</a> and <a href="https://www.autoevolution.com/">autoevolution</a> under <a href="/world/LICENSE-DATA.txt">ODbL 1.0</a>. Coverage varies by market and model.</p></>
}

function Model({model, models, variants}) {
  const [params,setParams] = useSearchParams()
  const {state} = useLocation()
  const [message,setMessage] = useState('')
  let configuration
  try { configuration = worldSelection(model, variants, params) }
  catch(error) { return <section><h1>Build unavailable</h1><p role="alert">{error.message}</p><Link to={worldPath(model.id)}>Open standard vehicle</Link></section> }
  const {spec,year,selected} = configuration
  const [start,end] = yearLimits(model,spec)
  const id = 'world-'+model.id
  function change(values) { setMessage(''); setParams(values,{replace:true,state}) }
  function save(){
    try{
      const build=state?.garageId ? updateLocalBuild(state.garageId,id,selected)
        : rememberBuild(id,selected,null,[model.make,model.model,year].filter(Boolean).join(' '))
      setParams(selected,{replace:true,state:{...state,garageId:build.id}})
      setMessage('Saved to your garage.')
    }catch {setMessage('Could not save this build. Check that it still exists and browser storage is available.')}
  }
  return <><header><Link to={{pathname:'/catalogue',search:state?.catalogueQuery || ''}}>← World catalogue</Link><h1>{model.make} {model.model}</h1></header>
    <div className="toolbar">{variants.length>0 && <label>Generation and powertrain<select value={spec.id} onChange={e=>change({variant:e.target.value})}>{variants.map(v=><option key={v.id} value={v.id}>{v.generation} · {v.engine}</option>)}</select></label>}
    {start && end>=start && <label>Model year<select value={year} onChange={e=>change({...spec && {variant:spec.id},year:e.target.value})}>{Array.from({length:end-start+1},(_,i)=><option key={i}>{start+i}</option>)}</select></label>}</div>
    {spec ? <dl className="spec-grid">{[['Output',spec.hp,'hp'],['Torque',spec.torque,'Nm'],['Top speed',spec.top,'km/h'],['0–100 km/h',spec.acceleration,'s'],['Transmission',spec.transmission,''],['Drivetrain',spec.drive,'']].map(([label,value,unit])=><div className="panel" key={label}><dt>{label}</dt><dd>{value ? value+' '+unit : 'Unlisted'}</dd></div>)}</dl> : <p>Powertrain specifications are unlisted for this model.</p>}
    <section><h2>Cross-car parts</h2><p className="caption">Listed applications assume the original 2.4 L BRZ or GR86 configuration and stock mounting points.</p>
    {parts.map(part=>{const installed=selected[part.slot]===part.id, allowed=Boolean(fits(part,model,spec,year))
      return <div className="part-row" key={part.id}><div><strong>{part.name}</strong><p>{part.id} · <a href={part.source}>Manufacturer application</a></p></div>
      <button disabled={!allowed} onClick={()=>{const next={...selected}; if(installed) delete next[part.slot]; else next[part.slot]=part.id; change(next)}}>{installed?'Remove':allowed?'Install':'Fit unconfirmed'}</button></div>})}</section>
    <GarageDonor models={models} model={model} spec={spec} year={year} selected={selected} install={change}/>
    <div className="actions"><button onClick={save}>{state?.garageId?'Save changes':'Save to garage'}</button>
    <Link to={'/drive?'+new URLSearchParams({car:id,...selected})}>Test drive</Link><Link to="/">Your garage</Link></div>{message && <p role="status">{message}</p>}</>
}

export default function WorldCatalogue() {
  const {id}=useParams()
  const index=useCatalogueFile('/world/index.json')
  const model=index.data?.find(m=>m.id===id)
  const group=useCatalogueFile(model ? '/world/'+model.group+'.json' : null)
  return <div className="workshop">{!index.data ? <Loading file={index}/> : !id ? <Browse models={index.data}/> : !model ? <p>Unknown model. <Link to="/catalogue">Browse the catalogue</Link></p> : !group.data ? <Loading file={group}/> : <Model key={id} model={model} models={index.data} variants={group.data[id] || []}/>}</div>
}
