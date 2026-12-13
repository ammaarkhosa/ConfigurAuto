import { courseDistances } from './drive.js'

const prefix = 'configurauto.course.v1.'
const draftKey = 'configurauto.drive.draft.v1'
export const maxPoints = 10000
export const blankDraft = {course:'', points:[], name:'', savedId:''}

export function validPoint(point) {
  return Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)
    && Math.abs(point[0]) <= 85 && Math.abs(point[1]) <= 180
}

function validPoints(points) {
  return Array.isArray(points) && points.length <= maxPoints && points.every(validPoint)
}

export function readCourseDraft() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey))
    if (draft && validPoints(draft.points) && typeof draft.course === 'string'
      && typeof draft.savedId === 'string' && typeof draft.name === 'string') return draft
  } catch { /* Session storage can be disabled or contain an old record. */ }
  return blankDraft
}

export function storeCourseDraft(draft) {
  sessionStorage.setItem(draftKey,JSON.stringify(draft))
}

export function readCourses(storage=localStorage) {
  const result = []
  for (let i=0; i<storage.length; i++) {
    const key=storage.key(i)
    if (!key?.startsWith(prefix)) continue
    try {
      const item=JSON.parse(storage.getItem(key))
      if (item?.id && prefix+item.id===key && typeof item.name==='string'
        && validPoints(item.points) && item.points.length>=2) result.push(item)
    } catch { /* One unreadable course should not hide the others. */ }
  }
  return result.sort((a,b)=>a.name.localeCompare(b.name))
}

export function saveCourse(name,points,existingId='',storage=localStorage) {
  const title=name.trim()
  if (!title || title.length>80) throw Error('Enter a course name of up to 80 characters.')
  if (!validPoints(points) || points.length<2 || courseDistances(points).at(-1)<1)
    throw Error('Add at least two points spanning one metre.')
  if (existingId && !storage.getItem(prefix+existingId)) throw Error('This saved course was removed. Save a new copy.')
  const id=existingId || crypto.randomUUID()
  storage.setItem(prefix+id,JSON.stringify({id,name:title,points}))
  return id
}

export function removeCourse(id,storage=localStorage) {
  storage.removeItem(prefix+id)
}

export function parseGpx(text) {
  if (/<!DOCTYPE/i.test(text)) throw Error('Choose a GPX file without a document type declaration.')
  const xml=new DOMParser().parseFromString(text,'application/xml')
  const root=xml.documentElement
  if (root.localName!=='gpx' || xml.getElementsByTagName('parsererror').length) throw Error('Invalid GPX document.')
  const children=(node,name)=>Array.from(node.children).filter(el=>el.localName===name && el.namespaceURI===root.namespaceURI)
  const paths=[...children(root,'trk'),...children(root,'rte')]
  if(paths.length!==1) throw Error('Import one continuous GPX track or route at a time.')
  const path=paths[0]
  let nodes
  if(path.localName==='trk'){
    const segments=children(path,'trkseg')
    if(segments.length!==1) throw Error('Choose a track with one continuous segment.')
    nodes=children(segments[0],'trkpt')
  }else nodes=children(path,'rtept')
  if(nodes.length<2 || nodes.length>maxPoints) throw Error('Choose a course with 2 to 10,000 points.')
  const points=nodes.map(node=>['lat','lon'].map(key=>{
    const raw=node.getAttribute(key)?.trim()
    return raw ? Number(raw) : NaN
  }))
  if(!validPoints(points)) throw Error('The file contains a missing or out-of-range map coordinate.')
  if(courseDistances(points).at(-1)<1) throw Error('The course must span at least one metre.')
  return {points,name:(children(path,'name')[0]?.textContent || '').trim().slice(0,80)}
}

export function courseGpx(name,points) {
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const rows=points.map(([lat,lon])=>`<trkpt lat="${lat}" lon="${lon}"/>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="ConfigurAuto" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${escape(name)}</name><trkseg>\n${rows}\n</trkseg></trk></gpx>`
}
