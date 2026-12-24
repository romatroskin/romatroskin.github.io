import { STOPS, type StopId } from '@/film/stops'
import type { DishId } from '@/order/order'

const copy = Object.fromEntries(STOPS.map(({ id, title, body }) => [id, { title, body }])) as Record<StopId, { title: string; body: string }>
const dishes: Record<DishId, string> = { tonkotsu: 'Tonkotsu', miso: 'Spicy Miso', shoyu: 'Veggie Shoyu' }

export const en = {
  stops: copy,
  description: 'Websites, web apps and mobile apps for business, designed, built and launched by one developer.',
  start: 'Start a project',
  see: 'See what we build',
  skip: 'Skip to main content',
  header: {
    main: 'Main',
    home: 'Puff Puff Dev home',
    menu: 'Menu',
    open: 'Open menu',
    close: 'Close menu',
    links: { storefront: 'What we build', engine: 'How it works', contact: 'Contact' },
    other: { label: 'Español', href: '/es/', language: 'es' },
  },
  more: {
    full: 'Try the full version',
    fullLabel: 'Try the full version (opens in a new tab)',
    websites: { label: 'More about websites', href: '/websites-and-online-shops' },
    kumo: { label: 'How we built it', href: '/kumo-ramen' },
    watch: { label: 'How we made it', href: '/ovel-watch' },
    webApps: { label: 'More about web apps', href: '/custom-web-apps' },
    mobileApps: { label: 'More about mobile apps', href: '/mobile-apps' },
  },
  order: {
    dishes,
    label: (number: number) => `Order #${number}`,
    bowls: (count: number) => `${count} ${count === 1 ? 'bowl' : 'bowls'}`,
    received: 'Received',
    cooking: 'Cooking',
    ready: 'Ready',
  },
  demo: (name: string) => `${name}, demo`,
  shop: {
    name: 'Kumo Ramen shop',
    open: 'Open until late',
    add: 'Add',
    remove: 'Remove',
    pick: 'Pick a bowl. Nothing is charged.',
    placed: (number: number) => `Order #${number} placed. Scroll to follow it.`,
    place: 'Place order',
  },
  engine: {
    name: 'Order journey',
    nodes: {
      website: ['Website', 'Takes the order'],
      api: ['API', 'Checks and routes it'],
      payment: ['Payment', 'Confirms the amount'],
      database: ['Database', 'Keeps the record'],
      kitchen: ['Kitchen', 'Gets the ticket'],
    },
    accepted: 'Accepted',
    saved: 'Saved',
    /** Lit up on the racks in the scene. */
    racks: ['WEBSITE', 'API', 'PAYMENT', 'DATABASE', 'KITCHEN'],
  },
  dashboard: {
    name: 'Kitchen dashboard',
    title: 'Tonight at Kumo Ramen',
    sales: 'Sales',
    completed: 'Completed',
    waiting: 'Waiting',
    markReady: 'Mark ready',
    chart: (amount: number) => `Sales by hour. Now, 19:00, $${amount}.`,
  },
  phone: {
    name: 'Customer app',
    open: 'Tap to open',
    close: 'Tap to close',
    total: 'Total',
    ready: 'Your order is ready',
    cooking: 'Your order is cooking',
  },
  watch: {
    name: 'Watch film',
    alt: 'A mechanical watch with a blue ring, its parts visible through the glass.',
    full: 'Take it apart yourself',
    fullLabel: 'Take it apart yourself (opens in a new tab)',
    href: 'https://watch.puffpuff.dev/',
  },
  contact: {
    steps: ['Tell us the problem.', 'See a working first version.', 'Launch and keep improving.'],
    who: { text: 'You talk to the person who builds it: one developer, 17 years of experience.', link: 'Who you will work with', href: '/about' },
    required: 'required',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    errors: {
      name: 'Name is required',
      nameShort: 'Name must be at least 2 characters',
      email: 'Email is required',
      emailWrong: 'Please enter a valid email address',
      message: 'Message is required',
      messageShort: 'Message must be at least 10 characters',
    },
    failed: 'Your message was not sent. It is still here, so please try again.',
    send: 'Send message',
    sending: 'Sending…',
    privacy: 'We use your details only to answer you. The form is delivered by',
    thanks: 'Thank you.',
    arrived: 'Your message arrived. We will get back to you soon.',
    profile: (name: string) => `${name} profile (opens in new tab)`,
  },
  broken: {
    title: 'Something went wrong',
    body: "We're sorry, but something unexpected happened. Please try again or refresh the page.",
    retry: 'Try again',
  },
}

export type Text = typeof en
