import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  ContactShadows,
  Environment,
  Lightformer,
  Sparkles,
  useGLTF,
} from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'

const MODEL_URL = '/models/hero_diorama.glb'

class ModelBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function Diorama() {
  const { scene } = useGLTF(MODEL_URL)
  const root = useMemo(() => scene.clone(true), [scene])
  const flames = useRef<THREE.Object3D[]>([])
  const lamp = useRef<THREE.MeshStandardMaterial | null>(null)

  useEffect(() => {
    const flameObjects: THREE.Object3D[] = []
    root.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        const glow = /^window/.test(object.name)
          || /_flame$/.test(object.name)
          || object.name === 'glasses'
        object.castShadow = !glow
        object.receiveShadow = true
      }

      if (/_flame$/.test(object.name)) flameObjects.push(object)
      if (
        object.name === 'wall_lamps'
        && object instanceof THREE.Mesh
        && object.material instanceof THREE.MeshStandardMaterial
      ) {
        lamp.current = object.material
      }
    })
    flames.current = flameObjects
  }, [root])

  useFrame((state) => {
    const time = state.clock.elapsedTime
    for (const flame of flames.current) {
      flame.scale.set(
        1 + 0.12 * Math.sin(time * 13),
        1.4 + 0.3 * Math.sin(time * 9) + 0.1 * Math.sin(time * 23),
        1,
      )
    }
    if (lamp.current) lamp.current.emissiveIntensity = 3.2 + Math.sin(time * 2.1) * 0.3
  })

  return <primitive object={root} />
}

function FallbackDiorama() {
  const flame = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (!flame.current) return
    const time = state.clock.elapsedTime
    flame.current.scale.set(
      1 + 0.12 * Math.sin(time * 13),
      1.4 + 0.3 * Math.sin(time * 9),
      1,
    )
  })

  return (
    <group>
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.3, 3.3, 0.3, 64]} />
        <meshStandardMaterial color="#23252c" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[3.33, 3.33, 0.05, 64]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={2} />
      </mesh>
      <mesh position={[0, 0.325, 0]} receiveShadow>
        <cylinderGeometry args={[3.1, 3.1, 0.05, 64]} />
        <meshStandardMaterial color="#8a6743" roughness={0.6} />
      </mesh>

      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.85, 0.85, 0.06, 48]} />
        <meshStandardMaterial color="#6b4426" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.7, 16]} />
        <meshStandardMaterial color="#1b1c21" />
      </mesh>

      {[0, 1, 2, 3].map((index) => {
        const angle = (index * Math.PI) / 2
        return (
          <group
            key={index}
            position={[Math.cos(angle) * 1.25, 0.35, Math.sin(angle) * 1.25]}
            rotation={[0, -angle, 0]}
          >
            <mesh position={[0, 0.44, 0]} castShadow>
              <boxGeometry args={[0.42, 0.05, 0.42]} />
              <meshStandardMaterial color="#f59e0b" />
            </mesh>
            <mesh position={[0.19, 0.72, 0]} castShadow>
              <boxGeometry args={[0.04, 0.45, 0.4]} />
              <meshStandardMaterial color="#2b2d35" />
            </mesh>
            <mesh position={[0, 0.2, 0]} castShadow>
              <boxGeometry args={[0.36, 0.4, 0.36]} />
              <meshStandardMaterial color="#2b2d35" />
            </mesh>
          </group>
        )
      })}

      <mesh position={[0, 1.18, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.1, 12]} />
        <meshStandardMaterial color="#f3e8d0" />
      </mesh>
      <mesh ref={flame} position={[0, 1.27, 0]}>
        <sphereGeometry args={[0.03, 12, 12]} />
        <meshStandardMaterial color="#ffcc66" emissive="#ff9a2e" emissiveIntensity={6} />
      </mesh>
    </group>
  )
}

function Stage({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const width = useThree((state) => state.size.width)
  const shift = width > 900 ? 1.9 : 0
  const calm = useMemo(
    () => typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  useFrame((state, delta) => {
    const group = ref.current
    if (!group) return

    const time = state.clock.elapsedTime
    const sway = calm ? 0 : Math.sin(time * 0.35) * 0.4
    group.rotation.y = THREE.MathUtils.damp(
      group.rotation.y,
      0.15 + sway + state.pointer.x * 0.3,
      3,
      delta,
    )
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, -state.pointer.y * 0.05, 3, delta)
    group.position.x = THREE.MathUtils.damp(group.position.x, shift, 3, delta)
    group.position.y = -0.9 + (calm ? 0 : Math.sin(time * 0.9) * 0.07)
  })

  return (
    <group ref={ref}>
      {children}
      <pointLight position={[0, 1.7, 0]} color="#ffb15c" intensity={8} distance={6} decay={2} />
    </group>
  )
}

export default function HeroScene() {
  const holder = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const fancy = useMemo(() => typeof window !== 'undefined' && window.innerWidth > 640, [])

  useEffect(() => {
    const element = holder.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={holder} className="h-full w-full">
      <Canvas
        shadows
        dpr={[1, 1.6]}
        camera={{ position: [5.4, 3.4, 7.6], fov: 32 }}
        frameloop={visible ? 'always' : 'never'}
      >
        <color attach="background" args={['#121316']} />

        <hemisphereLight args={['#ffe8c8', '#1a1c22', 0.5]} />
        <directionalLight
          position={[5, 9, 6]}
          intensity={1.1}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
        />

        <Environment resolution={256} environmentIntensity={0.5}>
          <Lightformer
            form="rect"
            intensity={2}
            color="#ffe2b8"
            position={[0, 6, 0]}
            rotation-x={Math.PI / 2}
            scale={[10, 10, 1]}
          />
          <Lightformer
            form="rect"
            intensity={3}
            color="#9bd4ff"
            position={[-8, 2, 0]}
            rotation-y={Math.PI / 2}
            scale={[8, 3, 1]}
          />
        </Environment>

        <Stage>
          <ModelBoundary fallback={<FallbackDiorama />}>
            <Suspense fallback={null}>
              <Diorama />
            </Suspense>
          </ModelBoundary>
        </Stage>

        <ContactShadows position={[0, -1.6, 0]} opacity={0.45} scale={16} blur={2.8} far={3} />
        <Sparkles
          count={45}
          scale={[9, 5, 9]}
          size={3}
          speed={0.3}
          opacity={0.5}
          color="#fbbf24"
          position={[0, 1, 0]}
        />

        {fancy && (
          <EffectComposer multisampling={4}>
            <Bloom intensity={0.8} luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur />
            <Vignette offset={0.25} darkness={0.7} />
            <ToneMapping />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  )
}
