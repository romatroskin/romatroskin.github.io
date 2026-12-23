import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'

export function Effects() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.42} luminanceSmoothing={0.3} />
      <Noise premultiply opacity={0.16} />
      <Vignette offset={0.25} darkness={0.62} />
    </EffectComposer>
  )
}
