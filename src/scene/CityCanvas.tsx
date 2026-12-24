import { useEffect, useMemo, useRef, useState } from 'react'
import { FpsMeter } from './FpsMeter'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { SceneProps } from '@/experience/Backdrop'
import { useFilm } from '@/film/FilmContext'
import { stopIndex } from '@/film/stops'
import { useRoomy } from '@/film/useRoomy'
import { Curtain, expected } from './arrivals'
import { CameraRig } from './CameraRig'
import { isMeasuring } from '@/experience/measuring'
import { FrameWatch, nextQuality, qualityAt } from './quality'
import { ControlRoom } from './set/ControlRoom'
import { Effects } from './set/Effects'
import { Rain } from './set/Rain'
import { RainPhone } from './set/RainPhone'
import { ServerHall } from './set/ServerHall'
import { Shop } from './set/Shop'
import { Signal } from './set/Signal'
import { Sky, Sunrise } from './set/Sunrise'
import { Street } from './set/Street'
import { Towers } from './set/Towers'
import { Traffic } from './set/Traffic'
import { WatchScreen } from './set/WatchScreen'

function Lifecycle({ onReady, onLost }: Pick<SceneProps, 'onReady' | 'onLost'>) {
  const canvas = useThree((state) => state.gl.domElement)
  const [curtain] = useState(() => new Curtain())
  useFrame(() => {
    if (curtain.frame(performance.now(), expected())) onReady()
  })
  useEffect(() => {
    // Removed on unmount, because tearing the canvas down also loses its context.
    canvas.addEventListener('webglcontextlost', onLost)
    return () => canvas.removeEventListener('webglcontextlost', onLost)
  }, [canvas, onLost])
  return null
}

function QualityWatch({ onReading }: { onReading: (fps: number) => void }) {
  const watch = useMemo(() => new FrameWatch(), [])
  useFrame(() => {
    const fps = watch.frame(performance.now())
    if (fps !== null) onReading(fps)
  })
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

export default function CityCanvas({ experience, onReady, onLost }: SceneProps) {
  const visible = usePageVisible()
  const { positionRef, activeStop } = useFilm()
  const filmRef = useRef(positionRef.current ?? 0)
  const [level, setLevel] = useState(0)
  const quality = useMemo(() => qualityAt(experience, level), [experience, level])
  const stop = stopIndex(activeStop)
  const pinned = experience === 'full'
  const roomy = useRoomy()
  return (
    <Canvas
      flat
      frameloop={visible ? 'always' : 'never'}
      dpr={[1, quality.dpr]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ near: 0.2, far: 1200 }}
    >
      <Sky filmRef={filmRef} />
      {/* Only the wet road is lit; everything else glows by itself. */}
      <ambientLight intensity={Math.PI} />
      <CameraRig positionRef={positionRef} filmRef={filmRef} parallax={experience === 'full'} />
      <Towers count={quality.towers} fine={quality.dpr > 1.25} />
      <Street reflections={quality.reflections} near={stop <= 2} fine={quality.dpr > 1.25} />
      {stop <= 2 && <Traffic count={quality.cars} mirrored={!quality.reflections} fine={quality.dpr > 1.25} />}
      {/* Only what the camera is at, or about to reach, exists. */}
      {stop <= 2 && <Shop pinned={pinned} mirrored={!quality.reflections} fine={quality.dpr > 1.25} />}
      {stop >= 1 && stop <= 3 && <ServerHall fine={quality.dpr > 1.25} mirrored={quality.reflections} />}
      {stop >= 2 && stop <= 4 && <ControlRoom pinned={pinned} />}
      {stop >= 3 && stop <= 5 && <RainPhone pinned={pinned} />}
      {/* Where the film plays in the page instead, a second watch behind it would only distract. */}
      {stop >= 4 && pinned && roomy && <WatchScreen filmRef={filmRef} />}
      {stop >= 5 && <Sunrise filmRef={filmRef} />}
      <Rain count={quality.rain} />
      <Signal filmRef={filmRef} bloom={quality.bloom} />
      {quality.bloom && <Effects />}
      {isMeasuring() && <FpsMeter label={`${experience} level ${level}`} />}
      <QualityWatch onReading={(fps) => setLevel((now) => nextQuality(now, fps, experience))} />
      <Lifecycle onReady={onReady} onLost={onLost} />
    </Canvas>
  )
}
