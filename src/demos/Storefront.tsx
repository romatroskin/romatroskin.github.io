import { useState } from 'react'
import { DISHES, type DishId } from '@/order/order'
import { useOrder } from '@/order/OrderContext'
import { Bowl } from './Bowl'
import { DemoFrame } from './DemoFrame'
import styles from './demos.module.css'

const MENU = Object.keys(DISHES) as DishId[]

export function Storefront() {
  const { order, place } = useOrder()
  const [basket, setBasket] = useState<DishId[]>([])
  const total = basket.reduce((sum, id) => sum + DISHES[id].price, 0)
  const toggle = (id: DishId) =>
    setBasket((items) => (items.includes(id) ? items.filter((item) => item !== id) : [...items, id]))

  return (
    <DemoFrame name="Kumo Ramen shop" className={styles.shop}>
      <div className={styles.shopTop}>
        <strong>Kumo Ramen</strong>
        <span>Open until late</span>
      </div>
      <ul className={styles.menu}>
        {MENU.map((id) => {
          const added = basket.includes(id)
          return (
            <li key={id} data-added={added}>
              <Bowl dish={id} />
              <span className={styles.dish}>{DISHES[id].name}</span>
              <span>${DISHES[id].price}</span>
              <button type="button" onClick={() => toggle(id)} aria-label={`${added ? 'Remove' : 'Add'} ${DISHES[id].name}`}>
                {added ? 'Remove' : 'Add'}
              </button>
            </li>
          )
        })}
      </ul>
      <div className={styles.checkout}>
        <p role="status">
          {order.isDefault ? 'Pick a bowl. Nothing is charged.' : `Order #${order.number} placed. Scroll to follow it.`}
        </p>
        <button
          type="button"
          className={styles.place}
          disabled={basket.length === 0}
          onClick={() => {
            place(basket)
            setBasket([])
          }}
        >
          Place order{total > 0 && ` · $${total}`}
        </button>
      </div>
    </DemoFrame>
  )
}
