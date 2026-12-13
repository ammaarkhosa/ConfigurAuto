import {useState} from 'react'
import {Link,useLocation,useNavigate,useSearchParams} from 'react-router-dom'
import {personalVehicle} from '../utils/personalVehicle'
import {rememberBuild,updateLocalBuild} from '../utils/garage'

export default function PersonalVehicle(){
  const [params]=useSearchParams(), navigate=useNavigate()
  const {state}=useLocation()
  const [fields,setFields]=useState(()=>Object.fromEntries(params))
  const [message,setMessage]=useState('')
  function submit(event){
    event.preventDefault()
    try{
      const vehicle=personalVehicle(fields)
      if(event.nativeEvent.submitter?.value==='drive'){
        navigate('/drive?'+new URLSearchParams({car:'personal',...vehicle}));return
      }
      const build=state?.garageId ? updateLocalBuild(state.garageId,'personal',vehicle)
        : rememberBuild('personal',vehicle,null,[vehicle.year,vehicle.make,vehicle.model].filter(Boolean).join(' '))
      setFields(vehicle)
      navigate('/personal-vehicle?'+new URLSearchParams(vehicle),{replace:true,state:{garageId:build.id}})
      setMessage('Saved to your garage.')
    }catch(error){setMessage(error.message)}
  }
  return <div className="workshop"><header><Link to="/catalogue">← World catalogue</Link><h1>Add your own vehicle</h1><p>Keep a vehicle that is missing from the catalogue. Optional figures are owner-supplied and apply to its simulated drive.</p></header>
    <form onSubmit={submit}><div className="toolbar">{[['make','Make'],['model','Model'],['year','Model year'],['engine','Powertrain'],['sprint','0–100 km/h (s)'],['top','Top speed (km/h)']].map(([key,label])=><label key={key}>{label}<input required={['make','model'].includes(key)} maxLength={100} inputMode={['year','sprint','top'].includes(key)?'decimal':'text'} value={fields[key] || ''} onChange={e=>{setMessage('');setFields({...fields,[key]:e.target.value})}}/></label>)}</div>
    <p className="caption">Parts installation requires a matching catalogue application.</p>
    <div className="actions"><button value="save">{state?.garageId?'Save changes':'Save to garage'}</button><button value="drive">Test this vehicle</button><Link to="/">Your garage</Link></div></form>
    {message && <p role="status">{message}</p>}</div>
}
