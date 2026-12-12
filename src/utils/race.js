// All constants describe the game model. Times and pulls are illustrative.
export function simulateRace(left, right, mode, seed) {
  if (!['drag','pull'].includes(mode)) throw new Error('Unknown event.')
  let state = Number(seed) >>> 0
  function grip() {
    state = (Math.imul(1664525,state) + 1013904223) >>> 0
    return .98 + (state / 4294967296) * .04
  }
  const entries = [left,right].map(car=>{
    const {zeroToSixty, torque, drivetrain} = car.specs
    const torqueLbFt = parseFloat(torque)
    if (!(zeroToSixty>0) || !Number.isFinite(torqueLbFt) || torqueLbFt<=0 || !String(torque).includes('lb-ft')) throw new Error('This event requires 0–60 and lb-ft data for both vehicles.')
    const traction = grip()
    // Uniform acceleration to 60 mph, then cruise; compare elapsed time over 201.168 m.
    const speed = 26.8224
    const accelerationTime = zeroToSixty / traction
    const distanceAtSixty = speed * accelerationTime / 2
    const time = distanceAtSixty >= 201.168 ? Math.sqrt(2*201.168*accelerationTime/speed) : accelerationTime+(201.168-distanceAtSixty)/speed
    const pull = Math.min(torqueLbFt*1.35582*9/.33, 1600*9.81*.85*(drivetrain==='AWD'?1:.62))*traction
    return {id:car.id, name:car.make+' '+car.model, score:mode==='drag'?time:pull, traction}
  })
  const diff=entries[0].score-entries[1].score
  return {entries, mode, seed, winner: Math.abs(diff)<1e-8 ? null : (mode==='drag'?diff<0:diff>0)?0:1}
}
