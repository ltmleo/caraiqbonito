import React, { useEffect, useRef, useState } from "react";
import styles from "./styles.module.css";

const MONTHS_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/**
 * Ficha da cidade no topo de cada guia: foto, dados básicos e,
 * num bloco que abre e fecha, clima, custos e dicas rápidas.
 */
export default function CityCard({ city }) {
  const [imageOk, setImageOk] = useState(true);
  const imgRef = useRef(null);
  // The image may fail before React hydrates, so onError never fires.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setImageOk(false);
  }, []);
  if (!city) return null;

  const { name, heroImage, stayDays } = city;
  const currency = city.currency || "€";

  // Cidades no formato antigo (ex.: Istambul) não têm "stats".
  let stats = city.stats || [];
  if (stats.length === 0 && city.population) {
    stats = [
      { id: "populacao", label: "População", value: city.population },
      { id: "area", label: "Área", value: city.size },
      { id: "idioma", label: "Idiomas", value: (city.languages || []).join(", ") },
      { id: "fundacao", label: "Fundação", value: city.foundation },
    ].filter((s) => s.value);
  }

  const facts = [
    stayDays && { id: "dias", label: "Quanto tempo ficar", value: `${stayDays} dias` },
    ...stats,
  ].filter(Boolean);

  let seasons = [];
  if (city.weather?.seasons) {
    seasons = city.weather.seasons;
  } else if (city.seasons) {
    seasons = [
      { name: "Primavera", desc: city.seasons.spring },
      { name: "Verão", desc: city.seasons.summer },
      { name: "Outono", desc: city.seasons.autumn },
      { name: "Inverno", desc: city.seasons.winter },
    ].filter((s) => s.desc);
  }

  const idealMonths = (city.idealMonths || []).map((i) => MONTHS_PT[i]).filter(Boolean);
  const costs = city.costs || {};
  const costRows = [
    ["Econômico", costs.budget],
    ["Moderado", costs.mid],
    ["Confortável", costs.comfort],
  ].filter(([, v]) => v);
  const tips = city.tips || [];
  const hasMore = seasons.length > 0 || costRows.length > 0 || tips.length > 0;

  return (
    <section className={styles.sheet} aria-label={`Ficha de ${name}`}>
      {heroImage && imageOk && (
        <img ref={imgRef} className={styles.photo} src={heroImage} alt={name} onError={() => setImageOk(false)} />
      )}

      {facts.length > 0 && (
        <dl className={styles.facts}>
          {facts.map((f) => (
            <div key={f.id ?? f.label} className={styles.fact}>
              <dt>{f.label}</dt>
              <dd>
                {f.value}
                {f.sub && <span className={styles.sub}>{f.sub}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {hasMore && (
        <details className={styles.more}>
          <summary>Clima, custos e dicas rápidas</summary>
          <div className={styles.moreBody}>
            {seasons.length > 0 && (
              <div className={styles.block}>
                <h4>Clima</h4>
                <table className={styles.table}>
                  <tbody>
                    {seasons.map((s) => (
                      <tr key={s.name}>
                        <th scope="row">{s.name}</th>
                        {seasons.some((x) => x.temp) && <td className={styles.num}>{s.temp}</td>}
                        <td>{s.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {idealMonths.length > 0 && (
                  <p className={styles.note}>Melhores meses: {idealMonths.join(", ")}.</p>
                )}
              </div>
            )}

            {costRows.length > 0 && (
              <div className={styles.block}>
                <h4>Quanto custa por dia</h4>
                <table className={styles.table}>
                  <tbody>
                    {costRows.map(([label, value]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        <td className={styles.num}>
                          {currency} {Number(value).toLocaleString("pt-BR")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {costs.note && <p className={styles.note}>{costs.note}</p>}
              </div>
            )}

            {tips.length > 0 && (
              <div className={styles.block}>
                <h4>Dicas rápidas</h4>
                <ul className={styles.tips}>
                  {tips.map((t, i) => (
                    <li key={i} dangerouslySetInnerHTML={{ __html: t.text }} />
                  ))}
                </ul>
              </div>
            )}
          </div>
        </details>
      )}
    </section>
  );
}
