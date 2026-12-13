const prefix = 'configurauto.garage.v1.'

export function readGarage(storage = localStorage) {
  const builds = []
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index)
    if (!key?.startsWith(prefix)) continue
    try {
      const build = JSON.parse(storage.getItem(key))
      if (build.id && build.carId && build.selectedOptions) builds.push(build)
    } catch { /* Ignore individual unreadable records. */ }
  }
  return builds.sort((a, b) => b.savedAt - a.savedAt)
}

export function rememberBuild(carId, selectedOptions, serverId = null, name = '', storage = localStorage) {
  const existing = readGarage(storage).find(build => build.carId === carId &&
    Object.keys({...build.selectedOptions, ...selectedOptions}).every(key =>
      (build.selectedOptions[key] ?? null) === (selectedOptions[key] ?? null)) && build.name === name)
  const id = existing?.id ?? crypto.randomUUID()
  const build = { id, carId, selectedOptions, name, serverId: serverId ?? existing?.serverId ?? null, savedAt: Date.now() }
  storage.setItem(prefix + id, JSON.stringify(build))
  return build
}

export function renameBuild(id, name, storage = localStorage) {
  const build = JSON.parse(storage.getItem(prefix + id))
  if (build && name.trim()) storage.setItem(prefix + id, JSON.stringify({...build, name: name.trim().slice(0, 80)}))
}

export function duplicateBuild(build, title, storage = localStorage) {
  const copy = {...build, id:crypto.randomUUID(), name:(title + ' copy').slice(0,80), serverId:null, savedAt:Date.now()}
  storage.setItem(prefix + copy.id, JSON.stringify(copy))
  return copy
}

export function updateLocalBuild(id, carId, selectedOptions, storage = localStorage) {
  const build = JSON.parse(storage.getItem(prefix + id))
  if (!build || build.carId !== carId || build.serverId) throw Error('This local build is unavailable.')
  const updated = {...build, selectedOptions, savedAt:Date.now()}
  storage.setItem(prefix + id, JSON.stringify(updated))
  return updated
}

export function forgetBuild(id, storage = localStorage) {
  storage.removeItem(prefix + id)
}
