import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { SceneProps } from '@/experience/Backdrop'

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

export default function CityCanvas({ onReady, onLost }: SceneProps) {
  const visible = usePageVisible()
  return (
    <Canvas frameloop={visible ? 'always' : 'never'}>
      <color attach="background" args={['#05060f']} />
      <fogExp2 attach="fog" args={['#0a0c1e', 0.012]} />
      <Lifecycle onReady={onReady} onLost={onLost} />
    </Canvas>
  )
}
