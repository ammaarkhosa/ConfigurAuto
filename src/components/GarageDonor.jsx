import {useState} from 'react'
import {readGarage} from '../utils/garage'
import {fits,parts,worldSelection} from '../utils/worldCatalogue'
import {useCatalogueFile} from './useCatalogueFile'

export default function GarageDonor({models, model, spec, year, selected, install}) {
  const [choice,setChoice]=useState('')
  let builds
  try { builds=readGarage().filter(b=>b.carId.startsWith('world-') && parts.some(p=>b.selectedOptions[p.slot]===p.id)) }
  catch { builds=[] }
  const build=builds.find(b=>b.id===choice)
  const donor=build && models.find(m=>'world-'+m.id===build.carId)
  const group=useCatalogueFile(donor ? '/world/'+donor.group+'.json' : null)
  let configuration
  if(donor && group.data){
    try {configuration=worldSelection(donor,group.data[donor.id]||[],new URLSearchParams(build.selectedOptions))}
    catch {configuration=null}
  }
  if(!builds.length) return null
  return <section><h2>Match a garage build</h2><label>Donor build <select value={choice} onChange={e=>setChoice(e.target.value)}>
    <option value="">Choose a saved build</option>{builds.map(b=><option key={b.id} value={b.id}>{b.name || b.carId}</option>)}</select></label>
    {build && !configuration && <p role="status">{group.error ? <button onClick={group.retry}>Retry donor lookup</button> : group.data || !donor ? 'Donor fitment could not be verified.' : 'Loading donor parts…'}</p>}
    {configuration && parts.filter(p=>configuration.selected[p.slot]===p.id).map(p=>{
      const allowed=fits(p,model,spec,year), installed=selected[p.slot]===p.id
      return <div key={p.id} className="part-row"><span>{p.name} · {p.id}</span><button disabled={!allowed||installed} onClick={()=>install({...selected,[p.slot]:p.id})}>{installed?'Installed':allowed?'Use matching part':'No confirmed match'}</button></div>})}</section>
}
