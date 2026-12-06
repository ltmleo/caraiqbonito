import React from 'react';
import Link from '@docusaurus/Link';
import { useDocById, findFirstSidebarItemLink } from '@docusaurus/plugin-content-docs/client';
import type { Props } from '@theme/DocCard';
import styles from './styles.module.css';

// Plain text cards for generated index pages (e.g. "Atrações"), without the
// default emoji icons.
export default function DocCard({ item }: Props) {
  const doc = useDocById(item.type === 'link' ? item.docId ?? undefined : undefined);
  if (item.type !== 'link' && item.type !== 'category') return null;
  const href = item.type === 'category' ? findFirstSidebarItemLink(item) : item.href;
  if (!href) return null;

  const description =
    item.type === 'category'
      ? item.description ?? `${item.items.length} ${item.items.length === 1 ? 'item' : 'itens'}`
      : item.description ?? doc?.description;

  return (
    <Link to={href} className={styles.card}>
      <span className={styles.title}>{item.label}</span>
      {description && <span className={styles.description}>{description}</span>}
      <span className={styles.more}>Ler →</span>
    </Link>
  );
}
