export type StopId = 'city' | 'storefront' | 'engine' | 'control-room' | 'phone' | 'watch' | 'contact'

export const STOPS: { id: StopId; title: string; body: string }[] = [
  {
    id: 'city',
    title: 'We build the software your business runs on.',
    body: 'Websites, web apps and mobile apps, designed, built and launched by one developer.',
  },
  {
    id: 'storefront',
    title: 'Websites and shops that sell.',
    body: 'Fast pages, clear offers and a checkout people finish. Go on, order something.',
  },
  {
    id: 'engine',
    title: 'The engine behind it.',
    body: 'Backend, data, payments and integrations. This is your order on its way through.',
  },
  {
    id: 'control-room',
    title: 'Tools that run the day for you.',
    body: 'Dashboards, internal tools and automation. Your order just landed here.',
  },
  {
    id: 'phone',
    title: "In your customers' pockets.",
    body: 'iOS and Android apps from a single Flutter codebase.',
  },
  {
    id: 'watch',
    title: 'Let people look inside.',
    body: 'Keep scrolling and the watch opens up. We can make a film like this for what you sell.',
  },
  {
    id: 'contact',
    title: "Let's build yours.",
    body: 'Tell us what your business needs. We will read it and write back.',
  },
]

export const stopIndex = (id: StopId) => STOPS.findIndex((stop) => stop.id === id)
export const isStopId = (value: string): value is StopId => STOPS.some((stop) => stop.id === value)
