const FONT_WAIT = 3000

/** The signs are painted once, so their lettering has to be there first. */
function lettering() {
  const loaded = Promise.resolve(document.fonts?.load('700 112px Unbounded')).catch(() => {})
  return Promise.race([loaded, new Promise((done) => setTimeout(done, FONT_WAIT))])
}

export async function loadCity() {
  const [city] = await Promise.all([import('@/scene/CityCanvas'), lettering()])
  return city
}
