import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei'
import { ConceptCar } from './ConceptCar'
import * as THREE from 'three'
import { useConfigStore } from '../store/configStore'
import { findOptionById } from '../utils/optionCompatibility'

/** @typedef {import('../data/carTypes.js').Car} Car */

const CAMERA_PRESETS = {
  front: { position: [0, 1.1, 6.8], target: [0, 0.45, 0] },
  rear: { position: [0, 1.15, -6.8], target: [0, 0.45, 0] },
  side: { position: [7.8, 1.1, 0], target: [0, 0.45, 0] },
  threeQuarter: { position: [4.2, 1.65, 5.4], target: [0, 0.45, 0] },
  interior: { position: [1.15, 1.35, 1.85], target: [0.35, 1.05, 0.55] },
}

const PRESET_LABELS = {
  front: 'Front',
  rear: 'Rear',
  side: 'Side',
  threeQuarter: '3/4',
  interior: 'Cockpit',
}

/**
 * Live body paint depends on an isolated material slot inside the GLB.
 * If paintMaterialName does not match any material in the loaded scene, we log a warning —
 * many free downloads need to be opened in Blender (free) first to isolate and rename
 * the correct material before color-swapping works.
 */
function applyPaintColor(scene, paintMaterialName, hex) {
  let matched = false
  scene.traverse((child) => {
    if (!child.isMesh) return
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of materials) {
      if (!material) continue
      if ((material.name === paintMaterialName || (paintMaterialName === 'Paint 1 Carmine' && material.name === 'Paint 2 Carmine')) && material.color) {
        material.color.set(hex)
        material.needsUpdate = true
        matched = true
      }
    }
  })
  if (!matched) {
    console.warn(
      `[CarViewer] No material named "${paintMaterialName}" found. Open the GLB in Blender, isolate the body paint slot, and rename it to match car.paintMaterialName.`,
    )
  }
  return matched
}

/** @param {{ car: Car }} props */
function CarModel({ car, onPaint }) {
  const { scene } = useGLTF(car.modelPath, false, false)
  const selectedOptions = useConfigStore((s) => s.selectedOptions)
  const accentColor = useConfigStore((s) => s.accentColor)

  const paintHex = useMemo(() => {
    const paintId = selectedOptions.paint
    const paintOpt = paintId ? findOptionById(car, paintId) : undefined
    return paintOpt?.hex ?? accentColor
  }, [car, selectedOptions.paint, accentColor])

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true)
    function previewMaterial(material) {
      if (material.transmission > 0) {
        return new THREE.MeshStandardMaterial({color:'#516574', transparent:true, opacity:.45, roughness:.2})
      }
      return material.clone()
    }
    clone.traverse(node => {
      if (node.isMesh) node.material = Array.isArray(node.material) ? node.material.map(previewMaterial) : previewMaterial(node.material)
    })
    const bounds = new THREE.Box3().setFromObject(clone)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    const scale = 4.2 / Math.max(size.x, size.y, size.z)
    const root = new THREE.Group()
    root.add(clone)
    clone.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z))
    root.scale.setScalar(scale)
    return root
  }, [scene])
  useEffect(() => () => clonedScene.traverse(node => {
    if (node.isMesh) [node.material].flat().forEach(material => material.dispose())
  }), [clonedScene])

  useEffect(() => {
    const matched=applyPaintColor(clonedScene, car.paintMaterialName, paintHex)
    onPaint(matched ? paintHex : null)
  }, [clonedScene, car.paintMaterialName, paintHex, onPaint])

  return (
    <primitive object={clonedScene} dispose={null} />
  )
}

/**
 * @param {{
 *   presetKey: string,
 *   carId: string,
 *   autoRotate: boolean,
 *   onUserInteract: () => void,
 * }} props
 */
function SceneControls({ presetKey, carId, autoRotate, onUserInteract }) {
  const { camera, invalidate } = useThree()
  const controlsRef = useRef(/** @type {import('three-stdlib').OrbitControls | null} */ (null))
  const animationRef = useRef(/** @type {{ t: number, fromPos: THREE.Vector3, toPos: THREE.Vector3, fromTarget: THREE.Vector3, toTarget: THREE.Vector3 } | null} */ (null))

  const runPreset = useCallback(
    (key) => {
      const preset = CAMERA_PRESETS[key] ?? CAMERA_PRESETS.threeQuarter
      const controls = controlsRef.current
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        camera.position.set(...preset.position)
        controls?.target.set(...preset.target)
        controls?.update()
        invalidate()
        return
      }
      animationRef.current = {
        t: 0,
        fromPos: camera.position.clone(),
        toPos: new THREE.Vector3(...preset.position),
        fromTarget: controls ? controls.target.clone() : new THREE.Vector3(0, 0.45, 0),
        toTarget: new THREE.Vector3(...preset.target),
      }
    },
    [camera, invalidate],
  )

  useEffect(() => {
    runPreset('threeQuarter')
  }, [carId, runPreset])

  useEffect(() => {
    if (presetKey) runPreset(presetKey)
  }, [presetKey, runPreset])

  useFrame((_, delta) => {
    const anim = animationRef.current
    if (!anim) return
    anim.t = Math.min(1, anim.t + delta * 1.6)
    const eased = 1 - (1 - anim.t) ** 3
    camera.position.lerpVectors(anim.fromPos, anim.toPos, eased)
    if (controlsRef.current) {
      controlsRef.current.target.lerpVectors(anim.fromTarget, anim.toTarget, eased)
      controlsRef.current.update()
    }
    if (anim.t >= 1) animationRef.current = null
  })

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan
      minDistance={2.5}
      maxDistance={14}
      maxPolarAngle={Math.PI / 2 - 0.08}
      minPolarAngle={0.15}
      target={[0, 0.4, 0]}
      autoRotate={autoRotate}
      autoRotateSpeed={0.55}
      onStart={onUserInteract}
    />
  )
}

function ViewerSpinner() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-graphite/80">
      <div
        className="h-10 w-10 animate-spin rounded-full border-2 border-steel border-t-[var(--color-accent)]"
        role="status"
        aria-label="Loading 3D model"
      />
    </div>
  )
}

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border border-steel/30 bg-[#1a1b22] px-6 text-center">
          <p>3D preview unavailable on this device.</p>
          <button onClick={this.props.retry}>Retry 3D preview</button>
        </div>
      )
    }
    return this.props.children
  }
}

/** @param {{ car: Car }} props */
export default function CarViewer({ car }) {
  const [presetKey, setPresetKey] = useState('threeQuarter')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [autoRotate, setAutoRotate] = useState(!reduced)
  const resumeTimerRef = useRef(/** @type {ReturnType<typeof setTimeout> | null} */ (null))

  const paintHex = useConfigStore((s) => s.accentColor)

  const [appliedPaint, setAppliedPaint] = useState(null)
  const [detailed, setDetailed] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    setPresetKey('threeQuarter')
    setAutoRotate(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [car.id])

  const handleUserInteract = useCallback(() => {
    setAutoRotate(false)
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
    resumeTimerRef.current = setTimeout(() => {
      setAutoRotate(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    }, 3500)
  }, [])

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
    }
  }, [])

  return (
    <div data-rendered-paint={detailed ? appliedPaint : undefined} className="relative aspect-video w-full overflow-hidden rounded-lg border border-steel/30 bg-[#0c0d11]">
      <div className="absolute z-10 left-2 top-2 flex flex-wrap items-center gap-2 rounded bg-black/80 p-2 text-xs">
        <span>{detailed ? 'Car Concept · reference model' : 'Procedural concept preview'}</span>
        {detailed && <a href="/models/CREDITS.txt" target="_blank" rel="noreferrer">Model credits</a>}
        <button className="underline" onClick={() => setDetailed(!detailed)}>{detailed ? 'Use lightweight preview' : 'Load detailed 3D · 11.2 MiB'}</button>
      </div>
      <ModelErrorBoundary key={car.id + retry + detailed} retry={() => {useGLTF.clear('/models/CarConcept.glb'); setRetry(retry + 1)}}>
        <Suspense fallback={<ViewerSpinner />}>
          <Canvas
            frameloop={reduced ? 'demand' : 'always'}
            dpr={detailed ? 1 : [1, 1.5]}
            shadows
            camera={{ position: CAMERA_PRESETS.threeQuarter.position, fov: 42 }}
            gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
          >
            <color attach="background" args={['#0c0d11']} />
            <ambientLight intensity={0.35} />
            <directionalLight position={[8, 12, 6]} intensity={1.1} castShadow />
            <hemisphereLight args={['#ffffff', '#67748b', 2.4]}/>
            {detailed ? <CarModel onPaint={setAppliedPaint} car={{...car, modelPath:'/models/CarConcept.glb', paintMaterialName:'Paint 1 Carmine'}}/> : <ConceptCar paint={paintHex}/>}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
              <planeGeometry args={[20, 20]} />
              <shadowMaterial opacity={0.25} />
            </mesh>
            <ContactShadows frames={1} position={[0, 0, 0]} opacity={0.55} scale={12} blur={2.5} far={4} />
            <SceneControls
              presetKey={presetKey}
              carId={car.id}
              autoRotate={autoRotate}
              onUserInteract={handleUserInteract}
            />

          </Canvas>
        </Suspense>
      </ModelErrorBoundary>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 p-3">
        <div className="pointer-events-auto flex flex-wrap gap-1.5">
          {Object.entries(PRESET_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setPresetKey(key)
                handleUserInteract()
              }}
              className={`accent-ring rounded border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                presetKey === key
                  ? 'border-[var(--color-accent)] accent-text bg-graphite/90'
                  : 'border-steel/40 bg-graphite/80 text-steel hover:text-offwhite'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="font-tabular text-[10px] text-steel/80">{paintHex.toUpperCase()}</p>
      </div>
    </div>
  )
}
