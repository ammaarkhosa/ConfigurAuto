import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useCarsCatalog } from '../context/CarsContext'
import { apiFetch } from '../api/carsApi'
import { isApiEnabled } from '../api/config'
import { getEffectiveSpecs } from '../utils/effectiveSpecs'

const Stage=lazy(()=>import('../components/StudioStage'))
const historyKey='configurauto.studio.v1'
function previousSessions(){try{return JSON.parse(sessionStorage.getItem(historyKey)) || []}catch{return []}}

export default function Studio(){
  const {state}=useLocation(), {cars}=useCarsCatalog()
  const [carId,setCarId]=useState(state?.carId??cars[0]?.id)
  const car=cars.find(c=>c.id===carId)
  const selections=state?.carId===carId?state.selectedOptions??{}:{}
  const [language,setLanguage]=useState('en'),[style,setStyle]=useState('touring')
  const [session,setSession]=useState(()=>previousSessions().at(-1)??null),[busy,setBusy]=useState(false),[error,setError]=useState('')
  useEffect(()=>()=>window.speechSynthesis?.cancel(),[])
  async function generate(){
    if(!car)return
    window.speechSynthesis?.cancel();setBusy(true);setError('')
    try{
      const prior=previousSessions()
      const payload={carId, selectedOptions:selections, language, style, history:prior.map(s=>s.locationId).slice(-6)}
      let result
      if(isApiEnabled()) result=await apiFetch('/studio',{method:'POST',body:JSON.stringify(payload)})
      else {
        const hp=getEffectiveSpecs(car,selections).horsepower
        const text=language==='en'?(style==='track'?'A short lap puts the focus on response.':'On tour I would start with the seat and the view ahead.'):(style==='track'?'Una vuelta corta centra la atención en la respuesta.':'En un viaje empezaría por el asiento y la visibilidad.')
        result={mode:'offline',locationId:'offline',location:'Offline design studio',terrain:'track',color:'#777f91',script:car.make+' '+car.model+' · '+hp+' hp. '+text}
      }
      const record={...result,carId,language,style,paint:car.options.paint.find(p=>p.id===selections.paint)?.hex??car.options.paint[0]?.hex}
      setSession(record)
      try{sessionStorage.setItem(historyKey,JSON.stringify([...prior,record].slice(-6)))}catch{}
    }catch{setError('The review service is unavailable. Try again.')}finally{setBusy(false)}
  }
  return <div className="workshop"><header><h1>Review studio</h1><p>Prepare a draft script for your configured vehicle. Presenter filming is in development.</p></header>
    <fieldset className="toolbar" disabled={busy}><label>Vehicle<select value={carId} onChange={e=>setCarId(e.target.value)}>{cars.map(c=><option value={c.id} key={c.id}>{c.make} {c.model}</option>)}</select></label>
    <label>Language<select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="es">Español</option></select></label>
    <label>Review style<select aria-label="Review style" value={style} onChange={e=>setStyle(e.target.value)}><option value="touring">Touring</option><option value="track">Track</option></select></label>
    <button onClick={generate}>{busy?'Preparing review…':'Create review'}</button></fieldset>
    {error && <p role="alert">{error}</p>}
    {session && <section><h2>{session.location}</h2><p className="caption">{{live:'Live AI commentary',sample:'Sample script · AI provider unconfigured',offline:'Offline sample script', 'provider-unavailable':'Sample script · AI provider unavailable'}[session.mode]}</p>
    <p className="caption">Concept vehicle on an illustrative set.</p>
    <Suspense fallback={<p>Loading virtual set…</p>}><Stage session={session} paint={session.paint}/></Suspense>
    <p lang={session.language} className="transcript">{session.script}</p>
    {window.speechSynthesis && <div className="actions"><button onClick={()=>{const u=new SpeechSynthesisUtterance(session.script);u.lang=session.language;window.speechSynthesis.cancel();window.speechSynthesis.speak(u)}}>Read transcript with device voice</button><button onClick={()=>window.speechSynthesis.cancel()}>Stop reading</button></div>}</section>}
    </div>
}
