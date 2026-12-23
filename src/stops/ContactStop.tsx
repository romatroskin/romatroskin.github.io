import { ContactForm } from './ContactForm'
import { Stop } from './Stop'
import styles from './contact.module.css'

const STEPS = ['Tell us the problem.', 'See a working first version.', 'Launch and keep improving.']

export function ContactStop() {
  return (
    <Stop
      id="contact"
      actions={
        <ol className={styles.steps}>
          {STEPS.map((step) => <li key={step}>{step}</li>)}
        </ol>
      }
    >
      <ContactForm />
    </Stop>
  )
}
