import { useEffect, useRef, useState } from 'react'
import { FpsMeter } from './FpsMeter'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { SceneProps } from '@/experience/Backdrop'
import { useFilm } from '@/film/FilmContext'
import { CameraRig } from './CameraRig'
import { QUALITY } from './quality'
import { Effects } from './set/Effects'
import { Rain } from './set/Rain'
import { Shop } from './set/Shop'
import { Signal } from './set/Signal'
import { Street } from './set/Street'
import { Towers } from './set/Towers'

function Lifecycle({ onReady, onLost }: Pick<SceneProps, 'onReady' | 'onLost'>) {
  const canvas = useThree((state) => state.gl.domElement)
  const frames = useRef(0)
  useFrame(() => {
    // The second frame means the first one has been drawn.
    if (++frames.current === 2) onReady()
  })
  useEffect(() => {
    // Removed on unmount, because tearing the canvas down also loses its context.
    canvas.addEventListener('webglcontextlost', onLost)
    return () => canvas.removeEventListener('webglcontextlost', onLost)
  }, [canvas, onLost])
  return null
}

function usePageVisible() {
  const [visible, setVisible] = useState(() => !document.hidden)
  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return visible
}

const HAZE = '#141433'

export default function CityCanvas({ experience, onReady, onLost }: SceneProps) {
  const visible = usePageVisible()
  const { positionRef } = useFilm()
  const filmRef = useRef(positionRef.current ?? 0)
  const quality = QUALITY[experience]
  return (
    <Canvas
      flat
      frameloop={visible ? 'always' : 'never'}
      dpr={[1, quality.dpr]}
      gl={{ antialias: !quality.bloom, powerPreference: 'high-performance' }}
      camera={{ near: 0.2, far: 700 }}
    >
      <color attach="background" args={[HAZE]} />
      <fogExp2 attach="fog" args={[HAZE, 0.0066]} />
      {/* Only the wet road is lit; everything else glows by itself. */}
      <ambientLight intensity={Math.PI} />
      <CameraRig positionRef={positionRef} filmRef={filmRef} parallax={experience === 'full'} />
      <Towers count={quality.towers} />
      <Street reflections={quality.reflections} />
      <Shop pinned={experience === 'full'} />
      <Rain count={quality.rain} />
      <Signal filmRef={filmRef} bloom={quality.bloom} />
      {quality.bloom && <Effects />}
      {location.search.includes('fps') && <FpsMeter label={experience} />}
      <Lifecycle onReady={onReady} onLost={onLost} />
    </Canvas>
  )
}
