import { useId, useState } from 'react'
import { DISHES, orderTotal } from '@/order/order'
import { useOrder } from '@/order/OrderContext'
import { useText } from '@/text/TextContext'
import { DemoFrame } from './DemoFrame'
import { DishPhoto } from './DishPhoto'
import { dishNames } from './orderText'
import styles from './demos.module.css'

export function Phone() {
  const { order } = useOrder()
  const { phone, order: words } = useText()
  const [open, setOpen] = useState(false)
  const detailsId = useId()
  const ready = order.status === 'ready'
  const reached = ready ? 2 : 1

  return (
    <DemoFrame name={phone.name} className={styles.phone}>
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
        <span>{words.label(order.number)}: {dishNames(order, words)}</span>
        <small>{open ? phone.close : phone.open}</small>
      </button>
      {!open && (
        <div className={styles.bowls} data-testid="bowls">
          {order.items.map((id) => <DishPhoto key={id} dish={id} />)}
        </div>
      )}
      <div id={detailsId} className={styles.receipt}>
        {open && (
          <>
            <ul>
              {order.items.map((id) => (
                <li key={id}><span>{words.dishes[id]}</span><span>${DISHES[id].price}</span></li>
              ))}
            </ul>
            <p><span>{phone.total}</span><strong>${orderTotal(order)}</strong></p>
          </>
        )}
      </div>
      <div className={styles.progress} data-ready={ready}>
        <p role="status">{ready ? phone.ready : phone.cooking}</p>
        <ol>
          {[words.received, words.cooking, words.ready].map((step, index) => (
            <li key={step} data-done={index <= reached} aria-current={index === reached ? 'step' : undefined}>{step}</li>
          ))}
        </ol>
      </div>
    </DemoFrame>
  )
}
