const radians = Math.PI / 180

// Keep adjacent points on the same copy of a wrapping map.
export function mapPath(points) {
  let previous=points[0]?.[1] ?? 0
  return points.map(([lat,lon])=>{
    previous=lon+360*Math.round((previous-lon)/360)
    return [lat,previous]
  })
}

export function lapDuration(length,acceleration,cruiseKph) {
  const cruise=cruiseKph/3.6
  const rampLength=cruise*cruise/(2*acceleration)
  if(length<=rampLength) return Math.sqrt(2*length/acceleration)
  return cruise/acceleration+(length-rampLength)/cruise
}
export function courseDistances(points) {
  const ends = [0]
  for (let i=1; i<points.length; i++) {
    const [a,b] = points[i-1], [c,d] = points[i]
    const h = Math.sin((c-a)*radians/2)**2 + Math.cos(a*radians)*Math.cos(c*radians)*Math.sin((d-b)*radians/2)**2
    ends.push(ends[i-1] + 12742000*Math.asin(Math.sqrt(Math.min(1,h))))
  }
  return ends
}

export function positionOnCourse(points, ends, distance) {
  if (!points.length) return null
  const index = ends.findIndex(end => end >= distance)
  if (index < 0) return points.at(-1)
  if (!index) return points[0]
  const t = (distance-ends[index-1])/(ends[index]-ends[index-1] || 1)
  const [lat,lon] = points[index-1], [nextLat,nextLon] = points[index]
  const diff = (nextLon-lon+540)%360-180
  return [lat+t*(nextLat-lat),((lon+t*diff+540)%360)-180]
}

// A constant-acceleration start followed by cruise. Time and distance use SI units.
export function lapState(seconds, acceleration, cruiseKph, length) {
  const cruise = cruiseKph / 3.6, reach = cruise/acceleration
  const ramp = Math.min(Math.max(0,seconds),reach)
  const distance = .5*acceleration*ramp*ramp + Math.max(0,seconds-reach)*cruise
  return {distance:Math.min(length,distance), speed:Math.min(cruise,acceleration*ramp)*3.6, finished:distance>=length}
}
