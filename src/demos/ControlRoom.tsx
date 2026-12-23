import { useEffect, useRef } from 'react'
import { orderTotal } from '@/order/order'
import { useOrder } from '@/order/OrderContext'
import { DemoFrame } from './DemoFrame'
import { dishNames } from './orderText'
import styles from './demos.module.css'

// Sample day. The visitor's order is added on top.
const HOURS = [11, 12, 13, 14, 15, 16, 17, 18, 19]
const SALES = [42, 118, 136, 74, 38, 52, 96, 154, 128]
const SAMPLE = { completed: 41, waiting: 2, sales: SALES.reduce((a, b) => a + b, 0) }
const PEAK = 180

export function ControlRoom() {
  const { order, markReady } = useOrder()
  const ready = order.status === 'ready'
  const total = orderTotal(order)
  const readyLabel = useRef<HTMLElement>(null)
  const pressed = useRef(false)
  // The button disappears when pressed, so hand its focus to what replaces it.
  useEffect(() => {
    if (ready && pressed.current) readyLabel.current?.focus({ preventScroll: true })
    pressed.current = false
  }, [ready])
  const bars = SALES.map((value, i) => (i === SALES.length - 1 ? value + total : value))

  return (
    <DemoFrame name="Kitchen dashboard" className={styles.dashboard}>
      <h3>Tonight at Kumo Ramen</h3>
      <dl className={styles.figures}>
        <div><dt>Sales</dt><dd>${SAMPLE.sales + total}</dd></div>
        <div><dt>Completed</dt><dd data-testid="completed">{SAMPLE.completed + (ready ? 1 : 0)}</dd></div>
        <div><dt>Waiting</dt><dd>{SAMPLE.waiting + (ready ? 0 : 1)}</dd></div>
      </dl>
      <div className={styles.panels}>
        <ul className={styles.orders}>
          <li data-live="true">
            <span><strong>#{order.number}</strong> <span>{dishNames(order)}</span></span>
            {ready
              ? <em ref={readyLabel} tabIndex={-1}>Ready</em>
              : <button type="button" onClick={() => { pressed.current = true; markReady() }}>Mark ready</button>}
          </li>
          <li><span><strong>#1041</strong> <span>2 bowls</span></span><em>Cooking</em></li>
          <li><span><strong>#1040</strong> <span>1 bowl</span></span><em>Cooking</em></li>
        </ul>
        <svg
          className={styles.chart}
          viewBox="0 0 270 150"
          role="img"
          aria-label={`Sales by hour. Now, 19:00, $${bars[bars.length - 1]}.`}
        >
          {bars.map((value, i) => {
            const height = (value / PEAK) * 118
            const live = i === bars.length - 1
            return (
              <g key={HOURS[i]}>
                <rect x={i * 30 + 5} y={125 - height} width="20" height={height} rx="2" className={live ? styles.liveBar : styles.bar} />
                <text x={i * 30 + 15} y="144" textAnchor="middle">{HOURS[i]}</text>
              </g>
            )
          })}
        </svg>
      </div>
    </DemoFrame>
  )
}
