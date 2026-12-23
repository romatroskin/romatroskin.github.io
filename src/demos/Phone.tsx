import { useId, useState } from 'react'
import { DISHES, orderTotal } from '@/order/order'
import { useOrder } from '@/order/OrderContext'
import { DemoFrame } from './DemoFrame'
import { dishNames } from './orderText'
import styles from './demos.module.css'

export function Phone() {
  const { order } = useOrder()
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  const ready = order.status === 'ready'

  return (
    <DemoFrame name="Customer app" className={styles.phone}>
      <p className={styles.clock} aria-hidden="true">19:42</p>
      <button
        type="button"
        className={styles.notification}
        data-ready={ready}
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={() => setOpen((value) => !value)}
      >
        <strong>Kumo Ramen</strong>
        <span>Order #{order.number}: {dishNames(order)}</span>
        <small>{open ? 'Tap to close' : 'Tap to open'}</small>
      </button>
      <p role="status" className={styles.progress} data-ready={ready}>
        {ready ? 'Your order is ready' : 'Your order is cooking'}
      </p>
      <div id={detailsId} className={styles.receipt}>
        {open && (
          <>
            <ul>
              {order.items.map((id) => (
                <li key={id}><span>{DISHES[id].name}</span><span>${DISHES[id].price}</span></li>
              ))}
            </ul>
            <p><span>Total</span><strong>${orderTotal(order)}</strong></p>
          </>
        )}
      </div>
    </DemoFrame>
  )
}
