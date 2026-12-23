import { useOrder } from '@/order/OrderContext'
import { DemoFrame } from './DemoFrame'
import { dishNames } from './orderText'
import styles from './demos.module.css'

const NODES = [
  ['Website', 'Takes the order'],
  ['API', 'Checks and routes it'],
  ['Payment', 'Confirms the amount'],
  ['Database', 'Keeps the record'],
  ['Kitchen', 'Gets the ticket'],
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
        {NODES.map(([name, job], i) => (
          <li key={name} style={{ animationDelay: `${i * 0.6}s` }}>
            <strong>{name}</strong>
            <span>{job}</span>
          </li>
        ))}
      </ol>
    </DemoFrame>
  )
}
