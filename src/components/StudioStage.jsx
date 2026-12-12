import { Component, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ConceptCar } from './ConceptCar'

class StageBoundary extends Component {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<p>3D rendering is unavailable. The review transcript is below.</p>:this.props.children}
}

function Face({speaking}) {
  const jaw=useRef(null)
  useFrame(({clock})=>{if(jaw.current)jaw.current.scale.y=speaking?1+.55*Math.sin(clock.elapsedTime*18):1})
  return <group position={[0,1.58,0]}>
    <mesh><icosahedronGeometry args={[.175,1]}/><meshStandardMaterial color="#c49278"/></mesh>
    {[-.062,.062].map(x=><mesh key={x} position={[x,.025,.147]}><sphereGeometry args={[.014,8,6]}/><meshStandardMaterial color="#292825"/></mesh>)}
    <mesh ref={jaw} position={[0,-.057,.15]}><boxGeometry args={[.065,.016,.009]}/><meshStandardMaterial color="#704b45"/></mesh>
  </group>
}

export default function StudioStage({session, jacket, paint, avatar, speaking}) {
  const hills=session.terrain!=='track'
  return <div className="studio-stage" aria-label={'Virtual set in '+session.location}><StageBoundary><Canvas frameloop={speaking && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'always' : 'demand'} camera={{position:[5,2.4,6],fov:38}} onCreated={({camera})=>camera.lookAt(0,.65,0)} dpr={[1,1.5]}>
    <color attach="background" args={[session.color]}/><fog attach="fog" args={[session.color,8,25]}/>
    <hemisphereLight intensity={2.4}/><directionalLight position={[5,9,5]} intensity={2}/>
    <mesh rotation={[-Math.PI/2,0,0]}><planeGeometry args={[100,100]}/><meshStandardMaterial color={hills?'#756963':'#50565b'}/></mesh>
    {[-3,-2,-1,0,1,2,3].map(i=><mesh key={i} position={[i*4,0,-7-Math.abs(i)]}>{hills?<coneGeometry args={[5,4+Math.abs(i),6]}/>:<boxGeometry args={[3.6,1.4,1]}/>}<meshStandardMaterial color={session.color}/></mesh>)}
    <group position={[-.75,0,0]} rotation={[0,.25,0]}><ConceptCar paint={paint}/></group>
    <group scale={[avatar.scale,1/Math.sqrt(avatar.scale),avatar.scale]} position={[1.45,0,.65]} rotation={[0,.45,0]}>
      {[-.11,.11].map(x=><mesh key={x} position={[x,.4,0]}><capsuleGeometry args={[.09,.59,4,8]}/><meshStandardMaterial color="#27313a"/></mesh>)}
      <mesh position={[0,1.06,0]}><capsuleGeometry args={[.224,.32,4,8]}/><meshStandardMaterial color={jacket}/></mesh>
      {[-1,1].map(s=><mesh key={s} position={[s*.25,1.02,0]} rotation={[.14,0,s*.22]}><capsuleGeometry args={[.072,.37,4,8]}/><meshStandardMaterial color={jacket}/></mesh>)}
      <Face speaking={speaking}/>
      <mesh position={[0,1.69,-.018]}><sphereGeometry args={[.164,12,6,0,Math.PI*2,0,Math.PI*.5]}/><meshStandardMaterial color={avatar.hair}/></mesh>
    </group>
  </Canvas></StageBoundary></div>
}
