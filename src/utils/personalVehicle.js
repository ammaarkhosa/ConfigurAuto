export function personalVehicle(input) {
  const result = {}
  const allowed = ['make','model','year','engine','sprint','top']
  for (const key of Object.keys(input)) if (!allowed.includes(key)) throw Error('Unverified parts cannot be added to a personal vehicle.')
  for (const key of ['make','model','engine']) {
    const value = String(input[key] || '').trim()
    if ((!value && key !== 'engine') || value.length > 100) throw Error('Enter a make and model of up to 100 characters.')
    if (value) result[key] = value
  }
  for (const [key,min,max] of [['year',1800,new Date().getFullYear()+1],['sprint',0.1,600],['top',1,1500]]) {
    if (input[key] == null || input[key] === '') continue
    const value = Number(input[key])
    if (!Number.isFinite(value) || value < min || value > max || (key==='year' && !Number.isInteger(value)))
      throw Error('Check the '+key+' value ('+min+'–'+max+').')
    result[key]=String(value)
  }
  return result
}
