import { useEffect, useRef, useState } from 'react'
import { courseGpx, parseGpx, readCourses, removeCourse, saveCourse } from '../utils/courseLibrary'

export function exportCourse(name,points) {
  const url=URL.createObjectURL(new Blob([courseGpx(name,points)],{type:'application/gpx+xml'}))
  const link=document.createElement('a')
  link.href=url
  link.download=(name.replace(/[^\p{L}\p{N} -]/gu,'').trim() || 'course')+'.gpx'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

export default function CourseLibrary({draft,onChange,onLoad,running,canSave}) {
  const [courses,setCourses]=useState([])
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const importToken=useRef(0)
  function refresh() {
    try { setCourses(readCourses()) } catch { setMessage('Saved courses are unavailable in this browser.') }
  }
  useEffect(()=>{
    refresh()
    window.addEventListener('storage',refresh)
    return ()=>{importToken.current++;window.removeEventListener('storage',refresh)}
  },[])
  function save(id){
    try{
      const savedId=saveCourse(draft.name,draft.points,id)
      onChange({savedId,name:draft.name.trim()})
      refresh()
      setMessage('Course saved on this device.')
    }catch(e){setMessage(e.message)}
  }
  async function upload(event){
    const file=event.target.files[0]
    event.target.value=''
    if(!file)return
    const token=++importToken.current
    setBusy(true)
    try{
      if(file.size>2*1024*1024) throw Error('Choose a GPX file under 2 MB.')
      const imported=parseGpx(await file.text())
      if(token!==importToken.current)return
      onLoad({...imported,name:imported.name || file.name.replace(/\.gpx$/i,'').slice(0,80),savedId:''})
      setMessage('GPX imported. Save this course to keep a named copy.')
    }catch(e){if(token===importToken.current)setMessage(e.message)}
    finally{if(token===importToken.current)setBusy(false)}
  }
  return <fieldset disabled={running||busy} className="toolbar">
    <label>Saved courses<select aria-label="Saved courses" value={courses.some(c=>c.id===draft.savedId)?draft.savedId:''} onChange={e=>{
      const item=courses.find(c=>c.id===e.target.value)
      if(item){onLoad({savedId:item.id,name:item.name,points:item.points});setMessage('')}
    }}><option value="" disabled>Choose a saved course</option>{courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label>Course name<input maxLength={80} value={draft.name} onChange={e=>{onChange({name:e.target.value});setMessage('')}}/></label>
    <button disabled={!canSave||!draft.name.trim()} onClick={()=>save(draft.savedId)}>{draft.savedId?'Update saved course':'Save course'}</button>
    {draft.savedId && <><button disabled={!canSave||!draft.name.trim()} onClick={()=>save('')}>Save a copy</button>
    <button onClick={()=>{try{removeCourse(draft.savedId);onChange({savedId:''});refresh();setMessage('Saved copy removed. The points are still in your draft.')}catch{setMessage('Could not remove this course.')}}}>Remove saved copy</button></>}
    <label>Import GPX<input type="file" accept=".gpx,application/gpx+xml" onChange={upload}/></label>
    {message && <p role="status">{message}</p>}
  </fieldset>
}
