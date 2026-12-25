import { useState } from 'react'
import { DISHES, type DishId } from '@/order/order'
import { useOrder } from '@/order/OrderContext'
import { useText } from '@/text/TextContext'
import { DemoFrame } from './DemoFrame'
import { DishPhoto } from './DishPhoto'
import styles from './demos.module.css'

const MENU = Object.keys(DISHES) as DishId[]

export function Storefront() {
  const { order, place } = useOrder()
  const { shop, order: words } = useText()
  const [basket, setBasket] = useState<DishId[]>([])
  const total = basket.reduce((sum, id) => sum + DISHES[id].price, 0)
  const toggle = (id: DishId) =>
    setBasket((items) => (items.includes(id) ? items.filter((item) => item !== id) : [...items, id]))

  return (
    <DemoFrame name={shop.name} className={styles.shop}>
      <div className={styles.shopTop}>
        <strong>Kumo Ramen</strong>
        <span>{shop.open}</span>
      </div>
      <ul className={styles.menu}>
        {MENU.map((id) => {
          const added = basket.includes(id)
          return (
            <li key={id} data-added={added}>
              <DishPhoto dish={id} />
              <span className={styles.dish}>{words.dishes[id]}</span>
              <span className={styles.price}>${DISHES[id].price}</span>
              <button type="button" onClick={() => toggle(id)} aria-label={`${added ? shop.remove : shop.add} ${words.dishes[id]}`}>
                {added ? shop.remove : shop.add}
              </button>
            </li>
          )
        })}
      </ul>
      <div className={styles.checkout}>
        <p role="status">
          {order.isDefault ? shop.pick : shop.placed(order.number)}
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
          {shop.place}{total > 0 && ` · $${total}`}
        </button>
      </div>
    </DemoFrame>
  )
}
