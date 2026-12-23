import { useText } from '@/text/TextContext'
import { ContactForm } from './ContactForm'
import { Stop } from './Stop'
import styles from './contact.module.css'

export function ContactStop() {
  const { contact } = useText()
  return (
    <Stop
      id="contact"
      actions={
        <ol className={styles.steps}>
          {contact.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      }
    >
      <ContactForm />
    </Stop>
  )
}
