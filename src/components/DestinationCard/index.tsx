import React from 'react';
import Link from '@docusaurus/Link';
import styles from './styles.module.css';

export type CardDestination = {
  name: string;
  country: string;
  flag?: string;
  tagline?: string;
  stayDays?: string;
  image?: string;
  link: string;
  status?: string;
};

export default function DestinationCard({ dest }: { dest: CardDestination }) {
  return (
    <Link to={dest.link} className={styles.card}>
      <div className={styles.media}>
        {dest.image && (
          <img
            src={dest.image}
            alt=""
            loading="lazy"
            // Hotlinked photos can disappear; show the plain placeholder instead of a broken icon
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
        )}
        {dest.status === 'em-breve' && <span className={styles.soon}>Em breve</span>}
      </div>
      <span className={styles.meta}>
        {dest.flag && <span aria-hidden>{dest.flag} </span>}
        {dest.country}
        {dest.stayDays && <> · {dest.stayDays} dias</>}
      </span>
      <span className={styles.name}>{dest.name}</span>
      {dest.tagline && <span className={styles.tagline}>{dest.tagline}</span>}
    </Link>
  );
}
