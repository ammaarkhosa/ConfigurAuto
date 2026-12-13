import { Component } from 'react'
import { Canvas } from '@react-three/fiber'
import { ConceptCar } from './ConceptCar'

class StageBoundary extends Component {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<p>3D rendering is unavailable. The review transcript is below.</p>:this.props.children}
}

export default function StudioStage({session, paint}) {
  const hills=session.terrain!=='track'
  return <div className="studio-stage" aria-label={'Concept vehicle preview for '+session.location}><StageBoundary><Canvas frameloop="demand" camera={{position:[5,2.4,6],fov:38}} onCreated={({camera})=>camera.lookAt(0,.65,0)} dpr={[1,1.5]}>
    <color attach="background" args={[session.color]}/><fog attach="fog" args={[session.color,8,25]}/>
    <hemisphereLight intensity={2.4}/><directionalLight position={[5,9,5]} intensity={2}/>
    <mesh rotation={[-Math.PI/2,0,0]}><planeGeometry args={[100,100]}/><meshStandardMaterial color={hills?'#756963':'#50565b'}/></mesh>
    {[-3,-2,-1,0,1,2,3].map(i=><mesh key={i} position={[i*4,0,-7-Math.abs(i)]}>{hills?<coneGeometry args={[5,4+Math.abs(i),6]}/>:<boxGeometry args={[3.6,1.4,1]}/>}<meshStandardMaterial color={session.color}/></mesh>)}
    <group position={[-.75,0,0]} rotation={[0,.25,0]}><ConceptCar paint={paint}/></group>
  </Canvas></StageBoundary></div>
}
