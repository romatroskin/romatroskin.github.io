import type { FallbackProps } from 'react-error-boundary';
import { useText } from '@/text/TextContext';
import styles from './ErrorBoundary.module.css';

/**
 * App-level error fallback with retry functionality
 * Shows user-friendly message with option to retry
 * Development mode shows error details
 */
export function AppFallback({ error, resetErrorBoundary }: FallbackProps) {
  const { broken } = useText();
  return (
    <div className={styles.appFallback} role="alert">
      <div className={styles.errorCard}>
        <h1 className={styles.errorTitle}>{broken.title}</h1>
        <p className={styles.errorMessage}>
          {broken.body}
        </p>

        {/* Show error details in development only */}
        {import.meta.env.DEV && error instanceof Error && error.message && (
          <pre className={styles.errorDetails}>
            {error.message}
          </pre>
        )}

        <button
          className={styles.retryButton}
          onClick={resetErrorBoundary}
          type="button"
        >
          {broken.retry}
        </button>
      </div>
    </div>
  );
}
