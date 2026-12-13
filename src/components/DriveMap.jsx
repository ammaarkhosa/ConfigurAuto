import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { loadCatalogueFile } from '../utils/worldCatalogue'
import { mapPath } from '../utils/drive'

export default function DriveMap({points,position,view,onPick}) {
  const host=useRef(null), layers=useRef(null), pick=useRef(onPick)
  const [tileError,setTileError]=useState(false)
  useEffect(()=>{pick.current=onPick},[onPick])
  useEffect(()=>{
    const map=L.map(host.current,{scrollWheelZoom:false}).setView([28,12],2)
    let active=true
    map.createPane('land').style.zIndex='190'
    loadCatalogueFile('/courses/world-land.geojson').then(data=>{
      if(active) L.geoJSON(data,{pane:'land',interactive:false,attribution:'Natural Earth',
        style:{color:'#768984',weight:1,fillColor:'#dce1d4',fillOpacity:1}}).addTo(map)
    }).catch(()=>{})
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map)
    tiles.on('tileerror',()=>setTileError(true))
    const path=L.polyline([],{color:'#2892da',weight:5}).addTo(map)
    const car=L.circleMarker([0,0],{radius:7,color:'#141722',fillColor:'#ffb44b',fillOpacity:1})
    map.on('click',event=>pick.current([event.latlng.lat,((event.latlng.lng+540)%360)-180]))
    layers.current={map,path,car}
    return ()=>{active=false;map.remove();layers.current=null}
  },[])
  useEffect(()=>{
    const {map}=layers.current
    if(view?.bounds) map.fitBounds(mapPath(view.bounds),{padding:[25,25],maxZoom:16})
    else if(view?.center) map.setView(view.center,view.zoom)
  },[view])
  useEffect(()=>{layers.current.path.setLatLngs(mapPath(points))},[points])
  useEffect(()=>{
    const {map,car}=layers.current
    if(position){
      const [lat,lon]=position
      car.setLatLng([lat,lon+360*Math.round((map.getCenter().lng-lon)/360)]).addTo(map)
    }else car.remove()
  },[position])
  return <><div ref={host} className="drive-map" aria-label="Interactive driving map"/>
    {tileError && <p className="caption">Some map tiles are unavailable. The course line and simulation still work.</p>}</>
}
