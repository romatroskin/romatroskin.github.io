import { orderTotal } from '@/order/order'
import { useOrder } from '@/order/OrderContext'
import { useText } from '@/text/TextContext'
import { DemoFrame } from './DemoFrame'
import { dishNames } from './orderText'
import styles from './demos.module.css'

export function Engine() {
  const { order } = useOrder()
  const { engine, order: words } = useText()
  const { website, api, payment, database, kitchen } = engine.nodes
  const nodes = [
    [...website, words.bowls(order.items.length)],
    [...api, engine.accepted],
    [...payment, `$${orderTotal(order)}`],
    [...database, engine.saved],
    [...kitchen, order.status === 'ready' ? words.ready : words.cooking],
  ]
  return (
    <DemoFrame name={engine.name} className={styles.engine}>
      <p className={styles.ticket}>
        {words.label(order.number)}: {dishNames(order, words)}
      </p>
      {/* The key restarts the signal for each new order. */}
      <ol key={order.number} className={styles.nodes}>
        {nodes.map(([name, job, result]) => (
          <li key={name}>
            <strong>{name}</strong>
            <span>{job}</span>
            <span className={styles.result}>{result}</span>
          </li>
        ))}
      </ol>
    </DemoFrame>
  )
}
