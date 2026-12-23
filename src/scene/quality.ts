export interface Quality {
  towers: number
  rain: number
  dpr: number
  reflections: boolean
  bloom: boolean
}

export const QUALITY: Record<'lite' | 'full', Quality> = {
  lite: { towers: 180, rain: 400, dpr: 1.25, reflections: false, bloom: false },
  full: { towers: 600, rain: 2500, dpr: 1.75, reflections: true, bloom: true },
}
