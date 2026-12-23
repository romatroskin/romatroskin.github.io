import { useState, useCallback } from 'react';
import { useForm, ValidationError } from '@formspree/react';
import { SocialLinks } from './SocialLinks';
import styles from './contact.module.css';

interface FormData {
  name: string;
  email: string;
  message: string;
}

interface FormErrors {
  name: string;
  email: string;
  message: string;
}

interface TouchedFields {
  name: boolean;
  email: boolean;
  message: boolean;
}

// Formspree form ID for contact submissions
const FORMSPREE_FORM_ID = 'xwvqgrdl';

export function ContactForm() {
  const [state, handleSubmit] = useForm(FORMSPREE_FORM_ID);
  const [formData, setFormData] = useState<FormData>({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<FormErrors>({ name: '', email: '', message: '' });
  const [touched, setTouched] = useState<TouchedFields>({ name: false, email: false, message: false });

  const validateField = useCallback((field: keyof FormData, value: string): string => {
    switch (field) {
      case 'name':
        if (!value.trim()) return 'Name is required';
        if (value.trim().length < 2) return 'Name must be at least 2 characters';
        return '';
      case 'email':
        if (!value.trim()) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return 'Please enter a valid email address';
        }
        return '';
      case 'message':
        if (!value.trim()) return 'Message is required';
        if (value.trim().length < 10) return 'Message must be at least 10 characters';
        return '';
      default:
        return '';
    }
  }, []);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // If field was touched, validate on change for immediate feedback
    if (touched[name as keyof TouchedFields]) {
      setErrors(prev => ({ ...prev, [name]: validateField(name as keyof FormData, value) }));
    }
  }, [touched, validateField]);

  const handleBlur = useCallback((field: keyof FormData) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(prev => ({ ...prev, [field]: validateField(field, formData[field]) }));
  }, [formData, validateField]);

  const isFormValid = useCallback(() => {
    const nameError = validateField('name', formData.name);
    const emailError = validateField('email', formData.email);
    const messageError = validateField('message', formData.message);
    return !nameError && !emailError && !messageError;
  }, [formData, validateField]);

  const onSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    // Touch all fields to show any errors
    setTouched({ name: true, email: true, message: true });

    // Validate all fields
    const newErrors = {
      name: validateField('name', formData.name),
      email: validateField('email', formData.email),
      message: validateField('message', formData.message),
    };
    setErrors(newErrors);

    // Only submit if valid
    if (isFormValid()) {
      handleSubmit(e);
    } else {
      e.preventDefault();
      const first = (['name', 'email', 'message'] as const).find((field) => newErrors[field]);
      e.currentTarget.querySelector<HTMLElement>(`#contact-${first}`)?.focus();
    }
  }, [formData, validateField, isFormValid, handleSubmit]);

  // Show success message after form submission
  if (state.succeeded) {
    return (
      <div className={styles.contact}>
          <div className={styles.success} role="status" aria-live="polite">
            <h3>Thank you.</h3>
            <p>Your message arrived. We will get back to you soon.</p>
          </div>
          <SocialLinks />
        </div>
    );
  }

  return (
    <div className={styles.contact}>
        <form action={`https://formspree.io/f/${FORMSPREE_FORM_ID}`} method="POST" onSubmit={onSubmit} className={styles.form} noValidate>
          {/* People never see this field. Formspree drops messages that fill it in. */}
          <div hidden>
            <input name="_gotcha" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          </div>

          {/* Name field */}
          <div className={styles.field}>
            <label htmlFor="contact-name">
              Name <span aria-label="required">*</span>
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              onBlur={() => handleBlur('name')}
              aria-invalid={touched.name && !!errors.name}
              aria-describedby={errors.name ? 'name-error' : undefined}
              aria-required="true"
              className={styles.input}
              autoComplete="name"
            />
            {touched.name && errors.name && (
              <span id="name-error" className={styles.error} role="alert">
                {errors.name}
              </span>
            )}
            <ValidationError prefix="Name" field="name" errors={state.errors} />
          </div>

          {/* Email field */}
          <div className={styles.field}>
            <label htmlFor="contact-email">
              Email <span aria-label="required">*</span>
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={() => handleBlur('email')}
              aria-invalid={touched.email && !!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              aria-required="true"
              className={styles.input}
              autoComplete="email"
            />
            {touched.email && errors.email && (
              <span id="email-error" className={styles.error} role="alert">
                {errors.email}
              </span>
            )}
            <ValidationError prefix="Email" field="email" errors={state.errors} />
          </div>

          {/* Message field */}
          <div className={styles.field}>
            <label htmlFor="contact-message">
              Message <span aria-label="required">*</span>
            </label>
            <textarea
              id="contact-message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              onBlur={() => handleBlur('message')}
              aria-invalid={touched.message && !!errors.message}
              aria-describedby={errors.message ? 'message-error' : undefined}
              aria-required="true"
              className={styles.input}
              rows={5}
            />
            {touched.message && errors.message && (
              <span id="message-error" className={styles.error} role="alert">
                {errors.message}
              </span>
            )}
            <ValidationError prefix="Message" field="message" errors={state.errors} />
          </div>

          {state.errors && !state.submitting && (
            <p className={styles.failed} role="alert">
              Your message was not sent. It is still here, so please try again.
            </p>
          )}
          <button
            type="submit"
            disabled={state.submitting}
            aria-busy={state.submitting}
            className="cta"
          >
            {state.submitting ? 'Sending…' : 'Send message'}
          </button>
          <p className={styles.privacy}>
            We use your details only to answer you. The form is delivered by{' '}
            <a href="https://formspree.io/legal/privacy-policy/" target="_blank" rel="noopener noreferrer">Formspree</a>.
          </p>
        </form>

        <SocialLinks />
      </div>
  );
}
