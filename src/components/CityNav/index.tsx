import React, { useEffect, useRef } from 'react';
import Link from '@docusaurus/Link';
import { findFirstSidebarItemLink } from '@docusaurus/plugin-content-docs/client';
import type { PropSidebarItem } from '@docusaurus/plugin-content-docs';
import { useCity, strip } from './useCity';
import styles from './styles.module.css';

// Reading order of a guide; anything unknown goes to the end.
const ORDER = ['historia', 'imperdiveis', 'vale a visita', 'atracoes', 'comida', 'curiosidades', 'dicas'];
const key = (label: string) =>
  label.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const rank = (label: string) => {
  const i = ORDER.findIndex((k) => key(label).startsWith(k));
  return i === -1 ? ORDER.length : i;
};

function contains(item: PropSidebarItem, path: string): boolean {
  if (item.type === 'link') return strip(item.href) === path;
  if (item.type === 'category') {
    if (item.href && strip(item.href) === path) return true;
    return item.items.some((child) => contains(child, path));
  }
  return false;
}

export default function CityNav() {
  const city = useCity();
  const activeRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    // Keep the current section visible when the bar scrolls sideways (phones)
    const el = activeRef.current;
    const bar = el?.parentElement;
    if (el && bar && bar.scrollWidth > bar.clientWidth) {
      bar.scrollLeft = el.offsetLeft - bar.offsetLeft - (bar.clientWidth - el.offsetWidth) / 2;
    }
  }, [city?.path]);

  if (!city) return null;
  const { category, path, isOverview, destination, continent } = city;

  const sections = category.items
    .filter((item) => item.type === 'link' || item.type === 'category')
    .map((item) => ({
      label: item.label,
      href: item.type === 'category' ? item.href ?? findFirstSidebarItemLink(item) : item.href,
      active: contains(item, path),
    }))
    .filter((s) => s.href)
    .sort((a, b) => rank(a.label) - rank(b.label));

  const links = [{ label: 'Visão geral', href: category.href!, active: isOverview }, ...sections];

  return (
    <div className={styles.head}>
      <p className={styles.place}>
        {isOverview ? (
          <>
            {destination?.country}
            {continent && <> · {continent.continent}</>}
          </>
        ) : (
          <Link to={category.href!} className={styles.cityLink}>
            {category.label}
          </Link>
        )}
        {isOverview && destination?.stayDays && <> · {destination.stayDays} dias</>}
      </p>
      <nav className={styles.nav} aria-label={`Seções do guia de ${category.label}`}>
        {links.map((l) => (
          <Link
            key={l.href}
            to={l.href}
            ref={l.active ? activeRef : undefined}
            aria-current={l.active ? 'page' : undefined}
            className={l.active ? styles.active : styles.link}>
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
