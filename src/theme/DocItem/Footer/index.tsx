import React from 'react';
import Footer from '@theme-original/DocItem/Footer';
import type FooterType from '@theme/DocItem/Footer';
import type { WrapperProps } from '@docusaurus/types';
import Heading from '@theme/Heading';
import DestinationCard from '@site/src/components/DestinationCard';
import { useCity } from '@site/src/components/CityNav/useCity';
import styles from './styles.module.css';

type Props = WrapperProps<typeof FooterType>;

// At the end of a city overview, suggest the other guides of the same continent.
export default function FooterWrapper(props: Props) {
  const city = useCity();
  const others =
    city?.isOverview && city.continent
      ? city.continent.categories
          .flatMap((c) => c.destinations)
          .filter((d) => d.slug !== city.destination?.slug)
          .slice(0, 3)
      : [];

  return (
    <>
      <Footer {...props} />
      {others.length > 0 && (
        <section className={styles.more}>
          <Heading as="h2" className={styles.title}>
            Mais {city!.continent!.continent === 'Américas' ? 'nas' : 'na'} {city!.continent!.continent}
          </Heading>
          <div className={styles.grid}>
            {others.map((d) => (
              <DestinationCard key={d.slug} dest={d} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
