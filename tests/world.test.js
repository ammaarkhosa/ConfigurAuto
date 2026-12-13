import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { worldSelection, fits, parts } from '../src/utils/worldCatalogue.js'
import { courseDistances,positionOnCourse,lapState,lapDuration,mapPath } from '../src/utils/drive.js'
import { readCourses,saveCourse,removeCourse } from '../src/utils/courseLibrary.js'

const data = file => JSON.parse(fs.readFileSync(new URL('../public/'+file,import.meta.url),'utf8'))
const models=data('world/index.json')
const getModel=name=>models.find(m=>m.model===name)
const specs=model=>data('world/'+model.group+'.json')[model.id]

test('saved courses update by ID and an unreadable record does not hide valid routes',()=>{
  const records=new Map()
  const storage={get length(){return records.size},key:i=>[...records.keys()][i],getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)}
  const points=[[1,179.8],[1,-179.8]]
  const id=saveCourse(' Crossing ',points,'',storage)
  records.set('configurauto.course.v1.invalid','{')
  saveCourse('Reversed',[...points].reverse(),id,storage)
  assert.deepEqual(readCourses(storage),[{id,name:'Reversed',points:[...points].reverse()}])
  assert.throws(()=>saveCourse('Bad',[[1,2],[1,2]],'',storage))
  assert.throws(()=>saveCourse('Bad',[[1,2],[100,10]],'',storage))
  assert.ok(Math.abs(mapPath(points)[1][1]-180.2)<1e-8)
  removeCourse(id,storage)
  assert.deepEqual(readCourses(storage),[])
})

test('estimated drive time matches the acceleration and cruise playback',()=>{
  for(const length of [5,300,5000]){
    const end=lapDuration(length,2,95)
    assert.ok(Math.abs(lapState(end,2,95,length).distance-length)<1e-8)
    assert.ok(lapState(end-.1,2,95,length).distance<length)
  }
})

test('world index matches every make file and saved variant keys are unique per nameplate',()=>{
  const groups=new Map()
  for(const model of models){
    if(!groups.has(model.group)) groups.set(model.group,data('world/'+model.group+'.json'))
    const records=groups.get(model.group)[model.id]
    assert.equal(records.length,model.count)
    assert.equal(new Set(records.map(r=>r.id)).size,model.count)
    assert.doesNotThrow(()=>worldSelection(model,records,new URLSearchParams()))
  }
  assert.equal(new Set(models.map(m=>m.id)).size,models.length)
})

test('shared parts require an applicable powertrain, year and correct slot on restore',()=>{
  for(const model of [getModel('BRZ'),getModel('GR 86')]){
    const options=specs(model),current=options.find(s=>s.engine.startsWith('2.4L'))
    const valid=new URLSearchParams({variant:current.id,year:'2023',exhaust:'140909',intake:'GRM060095'})
    assert.equal(worldSelection(model,options,valid).selected.exhaust,'140909')
    for(const [key,value] of [['year','2021'],['year','2099'],['variant','unknown'],['exhaust','GRM060095'],['engine','custom']]){
      const invalid=new URLSearchParams(valid);invalid.set(key,value)
      assert.throws(()=>worldSelection(model,options,invalid))
    }
    assert.equal(fits(parts[0],model,{...current,engine:'2.0L 6MT'},2023),false)
  }
})

test('all bundled tracks have measurable paths and simulated drives stop at their endpoints',()=>{
  for(const track of data('courses/circuits.geojson').features){
    const points=track.geometry.coordinates.map(([lon,lat])=>[lat,lon])
    const ends=courseDistances(points),length=ends.at(-1)
    assert.ok(length>1000 && length<30000)
    assert.deepEqual(positionOnCourse(points,ends,0),points[0])
    assert.equal(lapState(1e5,2,100,length).distance,length)
  }
  const crossing=[[0,179],[0,-179]],ends=courseDistances(crossing)
  assert.ok(Math.abs(positionOnCourse(crossing,ends,ends[1]/2)[1])>179.9)
  assert.equal(lapState(2,2,100,1000).distance,4)
})
