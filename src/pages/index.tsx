import type { ReactNode } from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

import WorldMap from '@site/src/components/WorldMap';
import DestinationCard from '@site/src/components/DestinationCard';
import SocialBanner from '@site/src/components/SocialBanner';
import { catalogueData } from '@site/src/data/catalogueData';
import styles from './index.module.css';

const destinations = catalogueData.flatMap((continent) =>
  continent.categories.flatMap((category) => category.destinations),
);

const guideSections = [
  { title: 'História', text: 'Do começo até hoje, contada sem pressa e com as partes que os folhetos pulam.' },
  { title: 'Imperdíveis', text: 'O que vale o seu tempo, com horário, preço e se precisa reservar.' },
  { title: 'Vale a visita', text: 'Para quem tem um dia a mais: bairros, museus menores, bate-voltas.' },
  { title: 'Comida', text: 'Os pratos típicos, o que pedir e onde provar.' },
  { title: 'Curiosidades', text: 'Os fatos estranhos que fazem a gente olhar a cidade de outro jeito.' },
  { title: 'Dicas práticas', text: 'Transporte, dinheiro, clima e os erros que a gente já cometeu.' },
];

function Guides() {
  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.sectionHead}>
          <Heading as="h2" className={styles.sectionTitle}>
            Guias
          </Heading>
          <Link to="/catalogo" className={styles.more}>
            Ver o catálogo →
          </Link>
        </div>
        <div className={styles.grid}>
          {destinations.map((dest) => (
            <DestinationCard key={dest.slug} dest={dest} />
          ))}
        </div>
      </div>
    </section>
  );
}

function WhatsInside() {
  return (
    <section className={`${styles.section} ${styles.sectionAlt}`}>
      <div className="container">
        <div className={styles.split}>
          <div>
            <Heading as="h2" className={styles.sectionTitle}>
              O que tem em cada guia
            </Heading>
            <p className={styles.lead}>
              Todo destino segue o mesmo roteiro, então dá para comparar uma cidade com a outra.
            </p>
          </div>
          <dl className={styles.list}>
            {guideSections.map(({ title, text }) => (
              <div key={title} className={styles.listItem}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

function Compare() {
  return (
    <section className={styles.section}>
      <div className="container">
        <div className={styles.compare}>
          <p>
            <strong>Na dúvida entre duas cidades?</strong> O guia comparativo põe horários, preços e notas das
            atrações lado a lado.
          </p>
          <div className={styles.compareLinks}>
            <Link className={styles.button} to="/destinos/europa/guia-comparativo">
              Abrir o comparativo
            </Link>
            <Link className={styles.more} to="/blog">
              Ler o blog →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  const { siteConfig } = useDocusaurusContext();
  return (
    <Layout
      title={`${siteConfig.title} - Curiosidades e Dicas de Viagem`}
      description="Curiosidades, dicas e histórias sobre lugares incríveis.">
      <main className={styles.page}>
        <WorldMap />
        <Guides />
        <WhatsInside />
        <Compare />
        <SocialBanner />
      </main>
    </Layout>
  );
}
