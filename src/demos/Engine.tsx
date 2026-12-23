import { orderTotal, type Order } from '@/order/order'
import { useOrder } from '@/order/OrderContext'
import { DemoFrame } from './DemoFrame'
import { dishNames } from './orderText'
import styles from './demos.module.css'

const NODES: [name: string, job: string, result: (order: Order) => string][] = [
  ['Website', 'Takes the order', ({ items }) => `${items.length} ${items.length === 1 ? 'bowl' : 'bowls'}`],
  ['API', 'Checks and routes it', () => 'Accepted'],
  ['Payment', 'Confirms the amount', (order) => `$${orderTotal(order)}`],
  ['Database', 'Keeps the record', () => 'Saved'],
  ['Kitchen', 'Gets the ticket', ({ status }) => (status === 'ready' ? 'Ready' : 'Cooking')],
]

export function Engine() {
  const { order } = useOrder()
  return (
    <DemoFrame name="Order journey" className={styles.engine}>
      <p className={styles.ticket}>
        Order #{order.number}: {dishNames(order)}
      </p>
      {/* The key restarts the signal for each new order. */}
      <ol key={order.number} className={styles.nodes}>
        {NODES.map(([name, job, result]) => (
          <li key={name}>
            <strong>{name}</strong>
            <span>{job}</span>
            <span className={styles.result}>{result(order)}</span>
          </li>
        ))}
      </ol>
    </DemoFrame>
  )
}
