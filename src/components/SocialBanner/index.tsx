import React from 'react';
import styles from './styles.module.css';

const channels = [
  {
    name: 'Instagram',
    handle: '@caraiqbonito',
    href: 'https://www.instagram.com/caraiqbonito/',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'TikTok',
    handle: '@caraiqbonito',
    href: 'https://www.tiktok.com/@caraiqbonito',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M14 3v11.2a3.3 3.3 0 1 1-3.3-3.3M14 3c.4 2.6 2.2 4.4 5 4.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export default function SocialBanner() {
  return (
    <section className={styles.banner}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.text}>
          <p className={styles.kicker}>A viagem continua por lá</p>
          <h2 className={styles.title}>Fotos, vídeos e os bastidores de cada destino</h2>
        </div>
        <ul className={styles.links}>
          {channels.map((c) => (
            <li key={c.name}>
              <a className={styles.link} href={c.href} target="_blank" rel="noopener noreferrer">
                <span className={styles.icon}>{c.icon}</span>
                <span>
                  <span className={styles.name}>{c.name}</span>
                  <span className={styles.handle}>{c.handle}</span>
                </span>
                <span className={styles.arrow} aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
