import { useEffect, useState } from 'react'
import { useCarsCatalog } from '../context/CarsContext'
import { readGarage } from '../utils/garage'
import { getEffectiveSpecs } from '../utils/effectiveSpecs'
import { getSelectionConflicts } from '../utils/optionCompatibility'
import { simulateRace } from '../utils/race'

export default function Competition(){
  const {cars}=useCarsCatalog()
  const [builds]=useState(()=>{try{return readGarage()}catch{return []}})
  const entrants=[...cars]
  for (const build of builds) {
    const car=cars.find(c=>c.id===build.carId)
    if(car && !getSelectionConflicts(car,build.selectedOptions).length)
      entrants.push({...car,id:'garage-'+build.id,model:build.name||car.model+' (garage build)',specs:getEffectiveSpecs(car,build.selectedOptions)})
  }
  const [ids, setIds]=useState([cars[0]?.id,cars[1]?.id])
  const [mode,setMode]=useState('drag'), [seed,setSeed]=useState('42')
  const [race,setRace]=useState(null), [elapsed,setElapsed]=useState(0), [error,setError]=useState('')
  useEffect(()=>{
    if(!race) return
    let frame
    const start=performance.now()
    function tick(now){const t=Math.min(5,(now-start)/1000);setElapsed(t);if(t<5)frame=requestAnimationFrame(tick)}
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[race])
  function run(){
    try {const pair=ids.map(id=>entrants.find(c=>c.id===id)); if(!pair.every(Boolean)||ids[0]===ids[1])throw new Error('Choose two different vehicles.')
      setError('');setElapsed(0);setRace(simulateRace(...pair,mode,seed))
    }catch(e){setError(e.message)}
  }
  const busy=race && elapsed<5
  return <div className="workshop"><header><h1>Competition</h1><p>Two cars, one virtual test. Replay a seed to reproduce the conditions.</p></header>
    <fieldset disabled={busy} className="toolbar">{ids.map((id,i)=><label key={i}>Lane {i+1}<select value={id} onChange={e=>{setRace(null);setIds(ids.map((x,j)=>j===i?e.target.value:x))}}>{entrants.map(c=><option key={c.id} value={c.id}>{c.make} {c.model}</option>)}</select></label>)}
    <label>Event<select aria-label="Event" value={mode} onChange={e=>{setRace(null);setMode(e.target.value)}}><option value="drag">Drag race</option><option value="pull">Tug-of-war</option></select></label>
    <label>Seed<input type="number" min="0" max="4294967295" value={seed} onChange={e=>{setRace(null);setSeed(e.target.value)}}/></label>
    <button onClick={run}>{race?'Replay':'Start event'}</button></fieldset>
    <p className="caption">{mode==='drag'?'Standing eighth-mile. Constant acceleration to 60 mph, then constant speed.':'Static pull. Assumed 1,600 kg, 9:1 gearing, 0.33 m tires and 0.85 friction. Driven load share is 62% for two-wheel drive and 100% for AWD.'} Seeded grip varies by ±2%. Game estimates.</p>
    {error && <p role="alert">{error}</p>}
    {race && <section className="panel"><h2 role="status">{elapsed<2?'Starting in '+Math.ceil(2-elapsed):elapsed<5?'Running':race.winner===null?'Dead heat':race.entries[race.winner].name+' wins'}</h2>
    <div aria-label={mode==='drag'?'Starting grid':'Tug-of-war course'} className={'course '+mode}>
      {mode==='pull' ? <div className="tug-team" style={{left:(50+(race.winner===null?0:race.winner===0?-1:1)*18*Math.max(0,(elapsed-2)/3))+'%'}}><i/><b/><i/></div> :
        race.entries.map((entry,index)=><div className="race-lane" key={entry.id}><i style={{left:(3+80*Math.max(0,(elapsed-2)/3)*race.entries[race.winner??0].score/entry.score)+'%',backgroundColor:index?'#cfa550':'#8abddd'}}/></div>)}
    </div>
    {race.entries.map(e=>{const best=race.entries[race.winner??0].score; const fraction=mode==='drag'?best/e.score:e.score/best
      return <div className="lane" key={e.id}><strong>{e.name}</strong><progress max={1} value={Math.max(0,(elapsed-2)/3)*fraction}/>{elapsed===5 && <span>{e.score.toFixed(mode==='drag'?2:0)} {mode==='drag'?'s':'N'}</span>}</div>})}
    </section>}</div>
}
