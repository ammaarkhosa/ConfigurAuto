import { lazy, Suspense, useEffect, useRef, useState } from 'react'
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
  const [language,setLanguage]=useState('en'),[style,setStyle]=useState('touring'),[jacket,setJacket]=useState('#2e495f')
  const [speaking,setSpeaking]=useState(false)
  const [session,setSession]=useState(()=>previousSessions().at(-1)??null),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const [avatar,setAvatar]=useState({scale:1,hair:'#372e31'})
  const [consent,setConsent]=useState(false), upload=useRef(0)
  useEffect(()=>()=>{window.speechSynthesis?.cancel();upload.current++},[])
  async function reference(file){
    const token=++upload.current
    if(!file)return
    try{
      if(!consent || !['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>3000000)throw Error('Choose a JPEG, PNG or WebP smaller than 3 MB.')
      const bitmap=await createImageBitmap(file,{resizeWidth:2,resizeHeight:2})
      const canvas=document.createElement('canvas');canvas.width=canvas.height=2
      const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,2,2);bitmap.close()
      if(upload.current===token){const [r,g,b]=ctx.getImageData(1,1,1,1).data;setAvatar({scale:.88+(r+b)/2048,hair:'rgb('+[r,g,b].map(v=>Math.round(v*.35)).join(',')+')'});setJacket('rgb('+Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3).join(',')+')');setError('')}
    }catch(e){setError(e.message)}
  }
  async function generate(){
    if(!car)return
    window.speechSynthesis?.cancel();setSpeaking(false);setBusy(true);setError('')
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
  return <div className="workshop"><header><h1>Review studio</h1><p>A fictional presenter reviews your vehicle on a staged virtual set.</p></header>
    <fieldset className="toolbar" disabled={busy}><label>Vehicle<select value={carId} onChange={e=>setCarId(e.target.value)}>{cars.map(c=><option value={c.id} key={c.id}>{c.make} {c.model}</option>)}</select></label>
    <label>Language<select aria-label="Language" value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="es">Español</option></select></label>
    <label>Review style<select aria-label="Review style" value={style} onChange={e=>setStyle(e.target.value)}><option value="touring">Touring</option><option value="track">Track</option></select></label>
    <button onClick={generate}>{busy?'Preparing review…':'Create review'}</button></fieldset>
    <details className="panel"><summary>Customize presenter</summary><p>Your image palette shapes a fictional character’s silhouette, hair and jacket. The image stays on this device.</p>
    <label><input type="checkbox" checked={consent} onChange={e=>{setConsent(e.target.checked);if(!e.target.checked){upload.current++;setAvatar({scale:1,hair:'#372e31'});setJacket('#2e495f')}}}/> I have permission to use this image.</label>
    {consent && <input aria-label="Reference photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>reference(e.target.files[0])}/>}</details>
    {error && <p role="alert">{error}</p>}
    {session && <section><h2>{session.location}</h2><p className="caption">{{live:'Live AI commentary',sample:'Sample script · AI provider unconfigured',offline:'Offline sample script', 'provider-unavailable':'Sample script · AI provider unavailable'}[session.mode]}</p>
    <Suspense fallback={<p>Loading virtual set…</p>}><Stage speaking={speaking} avatar={avatar} session={session} jacket={jacket} paint={session.paint}/></Suspense>
    <p lang={session.language} className="transcript">{session.script}</p>
    {window.speechSynthesis && <div className="actions"><button onClick={()=>{const u=new SpeechSynthesisUtterance(session.script);u.lang=session.language;window.speechSynthesis.cancel();u.onstart=()=>setSpeaking(true);u.onend=u.onerror=()=>setSpeaking(false);window.speechSynthesis.speak(u)}}>Read aloud</button><button onClick={()=>{window.speechSynthesis.cancel();setSpeaking(false)}}>Stop narration</button></div>}</section>}
    </div>
}
