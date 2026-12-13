const files = new Map()

export function loadCatalogueFile(path) {
  if (!files.has(path)) {
    files.set(path, fetch(path).then(response => {
      if (!response.ok) throw Error('Catalogue data is unavailable.')
      return response.json()
    }).catch(error => { files.delete(path); throw error }))
  }
  return files.get(path)
}

export const parts = [
  {slot:'intake', id:'GRM060095', name:'GrimmSpeed DRY-CON panel filter', source:'https://www.grimmspeed.com/products/dry-con-panel-filter-22-brz-gr86'},
  {slot:'exhaust', id:'140909', name:'Borla S-Type cat-back exhaust', source:'https://www.borla.com/products/subaru-brz-cat-back-exhaust-system-140909'},
]

export function yearLimits(model, spec) {
  return [spec?.start || model.start, Math.min(spec?.end || model.end || new Date().getFullYear(), new Date().getFullYear())]
}

export function fits(part, model, spec, year) {
  if (!parts.includes(part) || !model || !spec || !Number.isInteger(year)) return false
  const [start, end] = yearLimits(model, spec)
  const family = (model.make === 'Subaru' && model.model === 'BRZ') || (model.make === 'Toyota' && model.model === 'GR 86')
  return family && start && year >= Math.max(2022, start) && year <= Math.min(2026, end)
    && /^2\.4L\b/.test(spec.engine) && /Rear Wheel Drive/i.test(spec.drive)
}

export function worldSelection(model, variants, params) {
  const spec = params.has('variant') ? variants.find(v => v.id === params.get('variant')) : variants[0]
  if (params.has('variant') && !spec) throw Error('This powertrain is unavailable.')
  const [start, end] = yearLimits(model, spec)
  const year = params.has('year') ? Number(params.get('year')) : start
  if (params.has('year') && (!Number.isInteger(year) || !start || year < start || year > end))
    throw Error('This year falls outside the listed production range.')
  const selected = {}
  if (spec) selected.variant = spec.id
  if (year) selected.year = String(year)
  for (const key of params.keys()) {
    if (['variant','year'].includes(key)) continue
    const part = parts.find(p => p.slot === key && p.id === params.get(key))
    if (!part || !fits(part, model, spec, year)) throw Error('This component has no matching fitment record.')
    selected[key] = part.id
  }
  return {spec, year, selected}
}

export function worldPath(carId, selected = {}) {
  const query = new URLSearchParams(selected).toString()
  return '/catalogue/' + encodeURIComponent(carId.replace(/^world-/, '')) + (query ? '?' + query : '')
}
