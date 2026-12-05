import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  Billboard,
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  Sparkles,
  Text,
  useGLTF,
} from '@react-three/drei'
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { tablePosition } from '../layout'
import type { TableAvailability } from '../types'

const COLORS = {
  available: '#10b981',
  booked: '#ef4444',
  small: '#6b7280',
  selected: '#f59e0b',
}

function colorFor(table: TableAvailability, selected: boolean): string {
  if (selected) return COLORS.selected
  if (table.isAvailable) return COLORS.available
  return table.isBooked ? COLORS.booked : COLORS.small
}

function tableNumberOf(object: THREE.Object3D | null): number | null {
  let current: THREE.Object3D | null = object
  while (current) {
    const match = /^table_(\d+)$/.exec(current.name)
    if (match) return Number(match[1])
    current = current.parent
  }
  return null
}

type SceneProps = {
  tables: TableAvailability[]
  selectedId: number | null
  onSelect: (id: number) => void
  modelUrl?: string | null
}

type RigProps = SceneProps & { introDone: RefObject<boolean> }

type ChairInfo = {
  obj: THREE.Object3D
  base: THREE.Vector3
  dir: THREE.Vector3
  out: number
}

function TableTag({
  number,
  position,
}: {
  number: number
  position: [number, number, number]
}) {
  return (
    <Billboard position={position}>
      <Text
        fontSize={0.42}
        color="#ffffff"
        outlineWidth={0.05}
        outlineColor="#121316"
        anchorX="center"
        anchorY="middle"
        raycast={() => null}
      >
        {String(number)}
      </Text>
    </Billboard>
  )
}

function FallbackTable({
  table,
  selected,
  onSelect,
}: {
  table: TableAvailability
  selected: boolean
  onSelect: () => void
}) {
  const [x, z] = tablePosition(table.number)
  const radius = 0.55 + table.seats * 0.07

  return (
    <group position={[x, 0, z]}>
      <mesh
        position={[0, 0.5, 0]}
        castShadow
        onClick={(event: { object: THREE.Object3D; stopPropagation: () => void }) => {
          event.stopPropagation()
          if (table.isAvailable) onSelect()
        }}
      >
        <cylinderGeometry args={[radius, radius, 0.12, 40]} />
        <meshStandardMaterial
          color={colorFor(table, selected)}
          emissive={selected ? COLORS.selected : '#000000'}
          emissiveIntensity={selected ? 0.7 : 0}
        />
      </mesh>
      {Array.from({ length: table.seats }).map((_, index) => {
        const angle = (index / table.seats) * Math.PI * 2
        return (
          <mesh
            key={index}
            castShadow
            position={[
              Math.cos(angle) * (radius + 0.4),
              0.25,
              Math.sin(angle) * (radius + 0.4),
            ]}
          >
            <boxGeometry args={[0.35, 0.5, 0.35]} />
            <meshStandardMaterial color="#3a3d47" />
          </mesh>
        )
      })}
      <TableTag number={table.number} position={[0, 1.35, 0]} />
    </group>
  )
}

function SelectedGlow({ x, z }: { x: number; z: number }) {
  const ref = useRef<THREE.PointLight>(null)

  useFrame((state) => {
    if (ref.current) ref.current.intensity = 14 + Math.sin(state.clock.elapsedTime * 3) * 4
  })

  return <pointLight ref={ref} position={[x, 1.4, z]} color="#f59e0b" distance={5} decay={2} />
}

type ControlsLike = { target: THREE.Vector3 }

function CameraRig({
  focus,
  introDone,
}: {
  focus: THREE.Vector3 | null
  introDone: RefObject<boolean>
}) {
  const camera = useThree((state) => state.camera)
  const controls = useThree((state) => state.controls) as ControlsLike | null
  const home = useMemo(() => new THREE.Vector3(0, 13, 10), [])

  useFrame((_, delta) => {
    if (!introDone.current) {
      camera.position.lerp(home, 1 - Math.exp(-1.8 * delta))
      if (camera.position.distanceTo(home) < 0.1) introDone.current = true
    }

    if (controls) {
      const desired = focus
        ? new THREE.Vector3(focus.x * 0.5, 0, focus.z * 0.5)
        : new THREE.Vector3(0, 0, 0)
      const next = controls.target.clone().lerp(desired, 1 - Math.exp(-3 * delta))
      camera.position.add(next.clone().sub(controls.target))
      controls.target.copy(next)
    }
  })

  return null
}

function Restaurant({
  tables,
  selectedId,
  onSelect,
  introDone,
  modelUrl,
}: RigProps & { modelUrl: string }) {
  const { scene } = useGLTF(modelUrl)
  const root = useMemo(() => scene.clone(true), [scene])
  const hoverRef = useRef<number | null>(null)

  const rig = useMemo(() => {
    const groups = new Map<number, THREE.Object3D>()
    const tops = new Map<number, THREE.MeshStandardMaterial>()
    const chairs = new Map<number, ChairInfo[]>()
    const flames: { obj: THREE.Object3D; phase: number }[] = []
    const holder: { lamp: THREE.MeshStandardMaterial | null } = { lamp: null }

    root.traverse((object) => {
      let match = /^table_(\d+)$/.exec(object.name)
      if (match) groups.set(Number(match[1]), object)

      match = /^table_(\d+)_top$/.exec(object.name)
      if (match && object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
        tops.set(Number(match[1]), object.material)
      }

      match = /^table_(\d+)_chair_\d+$/.exec(object.name)
      if (match) {
        const number = Number(match[1])
        const base = object.position.clone()
        const list = chairs.get(number) ?? []
        list.push({
          obj: object,
          base,
          dir: new THREE.Vector3(base.x, 0, base.z).normalize(),
          out: 0,
        })
        chairs.set(number, list)
      }

      match = /^table_(\d+)_flame$/.exec(object.name)
      if (match) flames.push({ obj: object, phase: Number(match[1]) * 1.7 })

      if (
        object.name === 'wall_lamps'
        && object instanceof THREE.Mesh
        && object.material instanceof THREE.MeshStandardMaterial
      ) {
        holder.lamp = object.material
      }
    })

    return { groups, tops, chairs, flames, holder }
  }, [root])

  const { groups, tops, chairs, flames, holder } = rig
  const byNumber = useMemo(() => new Map(tables.map((table) => [table.number, table])), [tables])

  useEffect(() => {
    root.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        const glow = /^window_\d$/.test(object.name) || object.name.endsWith('_flame')
        object.castShadow = !glow
        object.receiveShadow = true
      }
    })
  }, [root])

  useEffect(() => {
    for (const table of tables) {
      const material = tops.get(table.number)
      if (!material) continue
      const selected = table.id === selectedId
      material.color.set(colorFor(table, selected))
      material.emissive.set(selected ? COLORS.selected : '#000000')
      material.emissiveIntensity = selected ? 0.7 : 0
    }
  }, [tables, selectedId, tops])

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime

    for (const table of tables) {
      const group = groups.get(table.number)
      if (!group) continue
      const selected = table.id === selectedId

      const targetY = hoverRef.current === table.number ? 0.06 : 0
      group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 8, delta)

      for (const chair of chairs.get(table.number) ?? []) {
        chair.out = THREE.MathUtils.damp(chair.out, selected ? 0.3 : 0, 5, delta)
        chair.obj.position.set(
          chair.base.x + chair.dir.x * chair.out,
          chair.base.y,
          chair.base.z + chair.dir.z * chair.out,
        )
      }

      if (selected) {
        const material = tops.get(table.number)
        if (material) material.emissiveIntensity = 0.55 + 0.25 * Math.sin(elapsed * 3)
      }
    }

    for (const flame of flames) {
      flame.obj.scale.set(
        1 + 0.12 * Math.sin(elapsed * 13 + flame.phase),
        1.4
          + 0.3 * Math.sin(elapsed * 9 + flame.phase)
          + 0.1 * Math.sin(elapsed * 23 + flame.phase * 2),
        1,
      )
    }

    if (holder.lamp) {
      holder.lamp.emissiveIntensity =
        3.6 + Math.sin(elapsed * 2.1) * 0.25 + Math.sin(elapsed * 7.3) * 0.12
    }
  })

  const tableFrom = (event: { object: THREE.Object3D }) => {
    const number = tableNumberOf(event.object)
    return number === null ? undefined : byNumber.get(number)
  }

  const selectedTable = tables.find((table) => table.id === selectedId)
  const selectedGroup = selectedTable ? groups.get(selectedTable.number) : undefined

  return (
    <>
      <primitive
        object={root}
        onClick={(event: { object: THREE.Object3D; stopPropagation: () => void }) => {
          const table = tableFrom(event)
          if (table?.isAvailable) {
            event.stopPropagation()
            onSelect(table.id)
          }
        }}
        onPointerOver={(event: { object: THREE.Object3D }) => {
          const table = tableFrom(event)
          if (table?.isAvailable) {
            hoverRef.current = table.number
            document.body.style.cursor = 'pointer'
          }
        }}
        onPointerOut={() => {
          hoverRef.current = null
          document.body.style.cursor = 'auto'
        }}
      />

      {tables.map((table) => {
        const group = groups.get(table.number)

        if (!group) {
          return (
            <FallbackTable
              key={table.id}
              table={table}
              selected={table.id === selectedId}
              onSelect={() => onSelect(table.id)}
            />
          )
        }

        return (
          <TableTag
            key={table.id}
            number={table.number}
            position={[group.position.x, 1.35, group.position.z]}
          />
        )
      })}

      {selectedGroup && <SelectedGlow x={selectedGroup.position.x} z={selectedGroup.position.z} />}
      <CameraRig focus={selectedGroup ? selectedGroup.position : null} introDone={introDone} />
    </>
  )
}

function FallbackRoom({ tables, selectedId, onSelect, introDone }: RigProps) {
  const selected = tables.find((table) => table.id === selectedId)
  const position = selected ? tablePosition(selected.number) : null
  const focus = position ? new THREE.Vector3(position[0], 0, position[1]) : null

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[22, 16]} />
        <meshStandardMaterial color="#23252c" roughness={0.9} />
      </mesh>

      {tables.map((table) => (
        <FallbackTable
          key={table.id}
          table={table}
          selected={table.id === selectedId}
          onSelect={() => onSelect(table.id)}
        />
      ))}

      {position && <SelectedGlow x={position[0]} z={position[1]} />}
      <CameraRig focus={focus} introDone={introDone} />
    </>
  )
}

export default function FloorPlan3D(props: SceneProps) {
  const [fancy, setFancy] = useState(true)
  const introDone = useRef(false)

  return (
    <div className="relative h-[420px] overflow-hidden rounded-2xl bg-panel sm:h-[520px]">
      <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 30, 24], fov: 45 }}>
        <color attach="background" args={['#121316']} />

        <hemisphereLight args={['#ffe8c8', '#1a1c22', 0.6]} />
        <directionalLight
          position={[6, 12, 6]}
          intensity={1.1}
          castShadow={fancy}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0005}
          shadow-camera-left={-11}
          shadow-camera-right={11}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-camera-near={1}
          shadow-camera-far={40}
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

        <Suspense fallback={null}>
          {props.modelUrl ? (
            <Restaurant {...props} modelUrl={props.modelUrl} introDone={introDone} />
          ) : (
            <FallbackRoom {...props} introDone={introDone} />
          )}
        </Suspense>

        {fancy ? (
          <Sparkles
            count={50}
            scale={[14, 3.5, 10]}
            size={2.5}
            speed={0.25}
            opacity={0.35}
            color="#ffe2b8"
            position={[0, 2, 0]}
          />
        ) : (
          <ContactShadows position={[0, 0.05, 0]} opacity={0.5} scale={20} blur={2.5} far={3} />
        )}

        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={7}
          maxDistance={24}
          maxPolarAngle={Math.PI / 2.2}
          onStart={() => {
            introDone.current = true
          }}
        />

        {fancy && (
          <EffectComposer multisampling={4}>
            <N8AO aoRadius={0.9} intensity={2.2} distanceFalloff={1.2} />
            <Bloom intensity={0.7} luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur />
            <Vignette offset={0.25} darkness={0.7} />
            <ToneMapping />
          </EffectComposer>
        )}
      </Canvas>

      <button
        type="button"
        onClick={() => setFancy((value) => !value)}
        className="absolute right-3 top-3 rounded-lg bg-panel/80 px-3 py-1.5 text-xs text-muted backdrop-blur hover:text-brand"
      >
        Effects: {fancy ? 'on' : 'off'}
      </button>
    </div>
  )
}
