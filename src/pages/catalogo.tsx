import React, { useState } from 'react';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import styles from './catalogo.module.css';

import DestinationCard from '@site/src/components/DestinationCard';
import { catalogueData } from '@site/src/data/catalogueData';

function normalize(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export default function Catalogo() {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('todos');

  const q = normalize(query.trim());
  const matches = (dest) => !q || normalize(`${dest.name} ${dest.country} ${dest.tagline ?? ''}`).includes(q);

  const filtered = catalogueData
    .filter((continent) => region === 'todos' || continent.slug === region)
    .map((continent) => ({
      ...continent,
      categories: continent.categories
        .map((category) => ({ ...category, destinations: category.destinations.filter(matches) }))
        .filter((category) => category.destinations.length > 0),
    }))
    .filter((continent) => continent.categories.length > 0);

  const total = catalogueData.reduce(
    (sum, continent) => sum + continent.categories.reduce((n, category) => n + category.destinations.length, 0),
    0,
  );

  return (
    <Layout title="Catálogo de Destinos" description="Todos os guias do Carai Que Bonito!, por região.">
      <main className={styles.page}>
        <header className={styles.header}>
          <div className="container">
            <Heading as="h1" className={styles.title}>Catálogo</Heading>
            <p className={styles.subtitle}>
              {total} guias, organizados por região. Busque pelo nome da cidade ou do país.
            </p>

            <input
              type="search"
              className={styles.search}
              placeholder="Buscar cidade ou país"
              aria-label="Buscar destino"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className={styles.tabs} role="tablist" aria-label="Filtrar por região">
              {[{ slug: 'todos', continent: 'Todos' }, ...catalogueData].map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  role="tab"
                  aria-selected={region === c.slug}
                  className={region === c.slug ? styles.tabActive : styles.tab}
                  onClick={() => setRegion(c.slug)}>
                  {c.continent}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="container">
          {filtered.length === 0 && <p className={styles.empty}>Nenhum destino encontrado para “{query}”.</p>}
          {filtered.map((continent) => (
            <section key={continent.continent} className={styles.continent}>
              <Heading as="h2" className={styles.continentTitle}>
                {continent.continent}
              </Heading>
              {continent.categories.map((category) => (
                <div key={category.name} className={styles.category}>
                  <Heading as="h3" className={styles.categoryTitle}>
                    {category.name}
                  </Heading>
                  <div className={styles.grid}>
                    {category.destinations.map((dest) => (
                      <DestinationCard key={dest.slug} dest={dest} />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      </main>
    </Layout>
  );
}
