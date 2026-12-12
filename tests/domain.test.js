import test from 'node:test'
import assert from 'node:assert/strict'
import {cars} from '../src/data/cars.js'
import {buildDefaultSelections, computeConfiguredPrice, getSelectionConflicts, mergeBuildSelections} from '../src/utils/optionCompatibility.js'
import {useConfigStore} from '../src/store/configStore.js'
import {encodeBuildPayload,decodeBuildPayload} from '../src/utils/buildShare.js'
import {getEffectiveSpecs} from '../src/utils/effectiveSpecs.js'
import {simulateRace} from '../src/utils/race.js'
import {rememberBuild,readGarage,renameBuild,forgetBuild} from '../src/utils/garage.js'

const car=cars.find(c=>c.make==='Ford')
test('stable catalogue IDs and valid option references',()=>{
  assert.equal(new Set(cars.map(c=>c.id)).size,cars.length)
  for(const c of cars){
    const options=Object.values(c.options).flat()
    const ids=new Set(options.map(o=>o.id))
    assert.equal(ids.size,options.length)
    for(const o of options) for(const id of [...(o.incompatibleWith??[]),...(o.compatibility?.requiresOptionIds??[])])assert.ok(ids.has(id))
    assert.deepEqual(getSelectionConflicts(c,buildDefaultSelections(c)),[])
  }
})
test('store rejects conflicting engine and gearbox in either order',()=>{
  const state=useConfigStore.getState
  for(const [first,second] of [[['engine','mustang-engine-darkhorse'],['transmission','mustang-trans-auto']],[['transmission','mustang-trans-auto'],['engine','mustang-engine-darkhorse']]]){
    state().initForCar(car);state().selectOption(...first);state().selectOption(...second)
    assert.equal(state().selectedOptions[first[0]],first[1]);assert.notEqual(state().selectedOptions[second[0]],second[1])
  }
})
test('price, effective specs and selected paint survive share restoration',()=>{
  const selected={...buildDefaultSelections(car),engine:'mustang-engine-darkhorse',paint:car.options.paint[1].id}
  const restored=mergeBuildSelections(car,decodeBuildPayload(encodeBuildPayload(selected)))
  assert.deepEqual(restored,selected)
  assert.equal(computeConfiguredPrice(car,restored),car.basePrice+4200+car.options.paint[1].priceAdd)
  assert.equal(getEffectiveSpecs(car,restored).horsepower,500)
  assert.equal(decodeBuildPayload('invalid'),null)
})
test('garage deduplicates identical selections and preserves renamed copies',()=>{
  const values=new Map(),storage={key:i=>[...values.keys()][i],get length(){return values.size},getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
  const selected=buildDefaultSelections(car),b=rememberBuild(car.id,selected,null,'',storage)
  rememberBuild(car.id,selected,'short-id','',storage)
  assert.equal(readGarage(storage).length,1);assert.equal(readGarage(storage)[0].serverId,'short-id')
  renameBuild(b.id,'Track day',storage);assert.equal(readGarage(storage)[0].name,'Track day')
  forgetBuild(b.id,storage);assert.deepEqual(readGarage(storage),[])
})
for(const mode of ['drag','pull'])test(mode+' outcomes and replay are driven by specifications and seed',()=>{
  const first=simulateRace(cars[0],cars[1],mode,213)
  assert.deepEqual(first,simulateRace(cars[0],cars[1],mode,213))
  const scores=first.entries.map(e=>e.score)
  assert.equal(scores[first.winner],mode==='drag'?Math.min(...scores):Math.max(...scores))
  assert.throws(()=>simulateRace({...car,specs:{}},car,mode,213))
})
