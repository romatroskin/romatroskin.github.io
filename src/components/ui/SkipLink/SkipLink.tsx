import { useText } from '@/text/TextContext';
import styles from './SkipLink.module.css';

interface SkipLinkProps {
  href: string;
  children?: React.ReactNode;
}

export function SkipLink({ href, children }: SkipLinkProps) {
  const { skip } = useText();
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) {
      target.setAttribute('tabindex', '-1');
      (target as HTMLElement).focus();
    }
  };

  return (
    <a href={href} onClick={handleClick} className={styles.skipLink}>
      {children ?? skip}
    </a>
  );
}
