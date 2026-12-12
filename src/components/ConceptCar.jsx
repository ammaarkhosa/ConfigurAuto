import { useMemo } from 'react'
import * as THREE from 'three'

function shell(frontToRear) {
  const positions = [], indices = []
  for (const [z, halfWidth, sill, shoulder, crown] of frontToRear) {
    for (const [x, y] of [[-halfWidth*.87,sill],[-halfWidth,shoulder],[-halfWidth*.72,crown],[halfWidth*.72,crown],[halfWidth,shoulder],[halfWidth*.87,sill]]) positions.push(x,y,z)
  }
  for(let row=1; row<frontToRear.length; row++){
    for(let col=0;col<6;col++){
      const a=(row-1)*6+col, b=(row-1)*6+(col+1)%6
      indices.push(a,b,b+6,a,b+6,a+6)
    }
  }
  for(const end of [0,(frontToRear.length-1)*6]) for(let i=1;i<5;i++) indices.push(end,end+i,end+i+1)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function ConceptCar({paint='#ac3540'}) {
  const body=useMemo(()=>shell([[2,.79,.27,.46,.5],[1.48,.95,.25,.61,.66],[.52,.98,.23,.68,.72],[-.95,.98,.24,.67,.71],[-1.82,.89,.29,.66,.69],[-2,.81,.34,.61,.62]]),[])
  const glass=useMemo(()=>shell([[.65,.78,.61,.66,.7],[-.05,.72,.68,.94,1.09],[-.8,.72,.68,.98,1.08],[-1.49,.79,.62,.71,.75]]),[])
  return <group>
    <mesh geometry={body} castShadow><meshStandardMaterial color={paint} side={THREE.DoubleSide} metalness={.38} roughness={.32}/></mesh>
    <mesh geometry={glass}><meshStandardMaterial color="#263848" side={THREE.DoubleSide} metalness={.4} roughness={.18}/></mesh>
    {[-1,1].flatMap(side=>[-1.25,1.25].map(axle=><group key={side+','+axle} position={[side*.91,.32,axle]} rotation={[0,0,Math.PI/2]}>
      <mesh castShadow><cylinderGeometry args={[.32,.32,.2,24]}/><meshStandardMaterial color="#17191d"/></mesh>
      <mesh position={[0,-side*.105,0]}><cylinderGeometry args={[.21,.21,.025,12]}/><meshStandardMaterial color="#88919e" metalness={.6}/></mesh>
    </group>))}
    {[-1,1].map(side=><mesh key={side} position={[side*.59,.47,2.01]}><boxGeometry args={[.34,.055,.015]}/><meshBasicMaterial color="#ecf5ff"/></mesh>)}
  </group>
}
