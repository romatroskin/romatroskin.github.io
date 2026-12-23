import { useId, useState } from 'react'
import { DISHES, orderTotal } from '@/order/order'
import { useOrder } from '@/order/OrderContext'
import { Bowl } from './Bowl'
import { DemoFrame } from './DemoFrame'
import { dishNames } from './orderText'
import styles from './demos.module.css'

const STEPS = ['Received', 'Cooking', 'Ready']

export function Phone() {
  const { order } = useOrder()
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  const ready = order.status === 'ready'
  const reached = ready ? 2 : 1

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
      {!open && (
        <div className={styles.bowls} data-testid="bowls">
          {order.items.map((id) => <Bowl key={id} dish={id} />)}
        </div>
      )}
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
      <div className={styles.progress} data-ready={ready}>
        <p role="status">{ready ? 'Your order is ready' : 'Your order is cooking'}</p>
        <ol>
          {STEPS.map((step, index) => (
            <li key={step} data-done={index <= reached} aria-current={index === reached ? 'step' : undefined}>{step}</li>
          ))}
        </ol>
      </div>
    </DemoFrame>
  )
}
