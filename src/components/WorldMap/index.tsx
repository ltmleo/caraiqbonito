import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';

import { catalogueData } from '@site/src/data/catalogueData';
import { countryNames } from './countryNames';
import styles from './styles.module.css';

const WIDTH = 1000;
const HEIGHT = 520;
const MAX_ZOOM = 8;
const MAX_MANUAL_ZOOM = 14;
const DRAG_THRESHOLD = 5; // px moved before a press becomes a drag
const LABEL_GAP = 34; // min. on-screen distance (px) between two labelled pins
const ANTARCTICA = '010';

type Destination = {
  name: string;
  country: string;
  flag: string;
  tagline: string;
  stayDays: string;
  isoCode: string;
  coordinates: { lat: number; lng: number } | null;
  image: string;
  link: string;
  slug: string;
};

type Pin = Destination & { continent: string; x: number; y: number };

const allDestinations = catalogueData.flatMap((continent) =>
  continent.categories.flatMap((category) =>
    (category.destinations as Destination[]).map((dest) => ({ ...dest, continent: continent.slug })),
  ),
);

/** Visible part of the SVG, in SVG units */
type Area = { x0: number; x1: number; y0: number; y1: number };
type Box = [[number, number], [number, number]];
type View = { k: number; x: number; y: number };

/** What the map is zoomed on: a region chip, or a country that was clicked */
type Focus = { kind: 'region'; slug: string } | { kind: 'country'; id: string };

function pointsBox(points: { x: number; y: number }[], pad: number): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return [
    [Math.min(...xs) - pad, Math.min(...ys) - pad],
    [Math.max(...xs) + pad, Math.max(...ys) + pad],
  ];
}

/** Zoom transform that frames `box` inside `area`, keeping `margin` SVG units clear. */
function frame([[x0, y0], [x1, y1]]: Box, area: Area, margin: number): View {
  const w = area.x1 - area.x0 - 2 * margin;
  const h = area.y1 - area.y0 - 2 * margin;
  const k = Math.min(MAX_ZOOM, w / (x1 - x0), h / (y1 - y0));
  return {
    k,
    x: (area.x0 + area.x1) / 2 - k * ((x0 + x1) / 2),
    y: (area.y0 + area.y1) / 2 - k * ((y0 + y1) / 2) + margin * 0.3, // room for labels above pins
  };
}

export default function WorldMap() {
  const { countries, graticule, sphere, pins } = useMemo(() => {
    const geo = feature(world as any, (world as any).objects.countries) as any;
    const land = geo.features.filter((f: any) => f.id !== ANTARCTICA);
    const projection = geoNaturalEarth1().fitExtent(
      [[10, 10], [WIDTH - 10, HEIGHT - 10]],
      { type: 'FeatureCollection', features: land } as any,
    );
    const path = geoPath(projection);
    // Zoom box of a country: its largest polygon, so that e.g. France isn't framed
    // together with French Guiana, nor the USA with Alaska
    const zoomBox = (f: any): Box => {
      if (f.geometry.type !== 'MultiPolygon') return path.bounds(f) as Box;
      const parts = f.geometry.coordinates.map((coordinates: any) => ({ type: 'Polygon', coordinates }));
      const largest = parts.reduce((a: any, b: any) => (path.area(b) > path.area(a) ? b : a));
      return path.bounds(largest) as Box;
    };
    const pins: Pin[] = allDestinations
      .filter((d) => d.coordinates)
      .map((d) => {
        const [x, y] = projection([d.coordinates!.lng, d.coordinates!.lat])!;
        return { ...d, x, y };
      });
    return {
      countries: land.map((f: any) => ({
        // A few disputed territories have no ISO code
        id: (f.id ?? f.properties.name) as string,
        name: countryNames[f.id ?? f.properties.name] ?? (f.properties.name as string),
        d: path(f)!,
        box: zoomBox(f),
      })),
      graticule: path(geoGraticule10())!,
      sphere: path({ type: 'Sphere' })!,
      pins,
    };
  }, []);

  const visitedIsos = useMemo(() => new Set(pins.map((p) => p.isoCode)), [pins]);
  const regions = useMemo(
    () => catalogueData.map((c) => ({ slug: c.slug, name: c.continent, icon: c.icon })),
    [],
  );

  const [focus, setFocus] = useState<Focus>({ kind: 'region', slug: 'mundo' });
  const [manual, setManual] = useState<View | null>(null); // after +/− or dragging
  const [activeSlug, setActiveSlug] = useState<string>(pins[0]?.slug);
  const active = pins.find((p) => p.slug === activeSlug);

  // Rendered size of the SVG. On phones it is taller than the viewBox ratio and
  // cropped at the sides (preserveAspectRatio="slice"); the card sits below the map.
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: WIDTH, h: HEIGHT });
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(() => setSize({ w: svg.clientWidth, h: svg.clientHeight }));
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const compact = size.w <= 720;
  const scale = Math.max(size.w / WIDTH, size.h / HEIGHT); // screen px per SVG unit
  const area = useMemo(() => {
    const visibleW = size.w / scale;
    const visibleH = size.h / scale;
    const x0 = (WIDTH - visibleW) / 2;
    const y0 = (HEIGHT - visibleH) / 2;
    // On wide screens the card floats over the map, so zoomed views keep clear of it
    return { x0: x0 + (compact ? 0 : visibleW * 0.34), x1: x0 + visibleW, y0, y1: y0 + visibleH };
  }, [size, scale, compact]);

  const margin = 40 / scale; // 40 screen px

  // Zoomed all the way out. The whole world is too small on a phone: frame every destination instead
  const homeView = useMemo<View>(
    () => (compact ? frame(pointsBox(pins, 10), area, margin) : { k: 1, x: 0, y: 0 }),
    [compact, pins, area, margin],
  );

  const focusView = useMemo<View>(() => {
    if (focus.kind === 'country') {
      const country = countries.find((c) => c.id === focus.id);
      if (country) return frame(country.box, area, margin);
    }
    if (focus.kind === 'region' && focus.slug !== 'mundo') {
      return frame(pointsBox(pins.filter((p) => p.continent === focus.slug), 10), area, margin);
    }
    return homeView;
  }, [focus, countries, pins, area, margin, homeView]);

  const view = manual ?? focusView;
  const zoomedIn = manual !== null || !(focus.kind === 'region' && focus.slug === 'mundo');

  /** Keeps the map covering the frame while panning */
  function clamp(v: View): View {
    const k = Math.min(MAX_MANUAL_ZOOM, Math.max(homeView.k, v.k));
    const vx0 = (WIDTH - size.w / scale) / 2;
    const vy0 = (HEIGHT - size.h / scale) / 2;
    const fit = (pos: number, span: number, v0: number, vSpan: number) =>
      span <= vSpan ? v0 + (vSpan - span) / 2 : Math.min(v0, Math.max(v0 + vSpan - span, pos));
    return {
      k,
      x: fit(v.x, WIDTH * k, vx0, size.w / scale),
      y: fit(v.y, HEIGHT * k, vy0, size.h / scale),
    };
  }

  /** Zoom by `factor` keeping the centre of the visible map in place */
  function zoomBy(factor: number) {
    const cx = (area.x0 + area.x1) / 2;
    const cy = (area.y0 + area.y1) / 2;
    const k = Math.min(MAX_MANUAL_ZOOM, Math.max(homeView.k, view.k * factor));
    setManual(clamp({ k, x: cx - ((cx - view.x) * k) / view.k, y: cy - ((cy - view.y) * k) / view.k }));
  }

  function focusOn(next: Focus) {
    setManual(null);
    setFocus(next);
  }

  function zoomToCountry(id: string) {
    focusOn({ kind: 'country', id });
    const pin = pins.find((p) => p.isoCode === id);
    if (pin) setActiveSlug(pin.slug);
  }

  const resetZoom = () => focusOn({ kind: 'region', slug: 'mundo' });

  // Drag to pan. A press only becomes a drag past DRAG_THRESHOLD, so plain clicks still work.
  const drag = useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, view, moved: false };
  }

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || !zoomedIn) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setManual(clamp({ k: d.view.k, x: d.view.x + dx / scale, y: d.view.y + dy / scale }));
  }

  function onPointerUp() {
    setDragging(false);
    // Clear after the click event that follows pointerup, so a drag doesn't also click
    setTimeout(() => (drag.current = null));
  }

  const wasDrag = () => drag.current?.moved === true;

  const focusedCountry = focus.kind === 'country' ? countries.find((c) => c.id === focus.id) : undefined;

  // Pins and labels keep a constant on-screen size whatever the zoom or screen width
  const pinScale = 1 / (view.k * scale);

  // Pins too close to an earlier pin (or to the active one) only show their label when active
  const crowded = useMemo(() => {
    const near = (p: Pin, q: Pin) => Math.hypot(p.x - q.x, p.y - q.y) * view.k * scale < LABEL_GAP;
    return new Set(
      pins
        .filter((p, i) => pins.slice(0, i).some((q) => near(p, q)) || (active && p !== active && near(p, active)))
        .map((p) => p.slug),
    );
  }, [pins, view.k, scale, active]);

  const countryCount = visitedIsos.size;
  const continentCount = new Set(pins.map((p) => p.continent)).size;

  return (
    <section className={styles.mapHero}>
      <div className={styles.inner}>
        <div className={styles.intro}>
          <span className={styles.eyebrow}>Atlas de viagens</span>
          <h1 className={styles.title}>
            Descubra o <em>Mundo</em>
          </h1>
          <p className={styles.subtitle}>
            Histórias, curiosidades e dicas de cada lugar por onde passamos. Toque num país para dar zoom e
            num ponto para conhecer o destino.
          </p>
          <ul className={styles.stats}>
            <li><strong>{pins.length}</strong> destinos</li>
            <li><strong>{countryCount}</strong> países</li>
            <li><strong>{continentCount}</strong> continentes</li>
          </ul>

          <div className={styles.toolbar} role="tablist" aria-label="Filtrar por região">
            {[{ slug: 'mundo', name: 'Mundo', icon: '🌍' }, ...regions].map((r) => (
              <button
                key={r.slug}
                type="button"
                role="tab"
                aria-selected={focus.kind === 'region' && focus.slug === r.slug && !manual}
                className={
                  focus.kind === 'region' && focus.slug === r.slug && !manual ? styles.chipActive : styles.chip
                }
                onClick={() => focusOn({ kind: 'region', slug: r.slug })}>
                <span aria-hidden>{r.icon}</span> {r.name}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.mapFrame}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="xMidYMid slice"
            className={[styles.svg, zoomedIn && styles.svgZoomed, dragging && styles.svgDragging]
              .filter(Boolean)
              .join(' ')}
            role="img"
            aria-label="Mapa-múndi com os destinos do guia"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={(e) => e.key === 'Escape' && resetZoom()}
            onClick={() => {
              // Clicking the sea zooms back out
              if (!wasDrag() && zoomedIn) resetZoom();
            }}>
            <defs>
              <radialGradient id="cqb-ocean" cx="50%" cy="45%" r="75%">
                <stop offset="0%" stopColor="var(--map-ocean-center)" />
                <stop offset="100%" stopColor="var(--map-ocean-edge)" />
              </radialGradient>
              <linearGradient id="cqb-visited" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E0926A" />
                <stop offset="100%" stopColor="#C4622D" />
              </linearGradient>
            </defs>

            <g
              className={styles.zoomLayer}
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
              <path d={sphere} fill="url(#cqb-ocean)" className={styles.sphere} />
              <path d={graticule} className={styles.graticule} />

              {countries.map((c) => {
                const visited = visitedIsos.has(c.id);
                const isActive = active?.isoCode === c.id;
                const isFocused = focusedCountry?.id === c.id;
                return (
                  <path
                    key={c.id}
                    d={c.d}
                    className={[
                      isActive ? styles.countryActive : visited ? styles.countryVisited : styles.country,
                      isFocused && !visited && styles.countryFocused,
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (wasDrag()) return;
                      // A second click on the zoomed country zooms back out
                      if (isFocused && !manual) resetZoom();
                      else zoomToCountry(c.id);
                    }}>
                    <title>{c.name}</title>
                  </path>
                );
              })}

              {pins.map((p) => {
                const isActive = p.slug === activeSlug;
                return (
                  <g
                    key={p.slug}
                    transform={`translate(${p.x} ${p.y}) scale(${pinScale})`}
                    className={isActive ? styles.pinActive : styles.pin}
                    tabIndex={0}
                    role="button"
                    aria-label={`${p.name}, ${p.country}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (wasDrag()) return;
                      setActiveSlug(p.slug);
                      if (p.isoCode) zoomToCountry(p.isoCode);
                    }}
                    onMouseEnter={() => setActiveSlug(p.slug)}
                    onFocus={() => setActiveSlug(p.slug)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveSlug(p.slug);
                      }
                    }}>
                    <circle r={22} className={styles.pinHit} />
                    <circle r={14} className={styles.pinPulse} />
                    <circle r={6} className={styles.pinDot} />
                    {(isActive || ((view.k > 1.5 || compact) && !crowded.has(p.slug))) && (
                      <text y={-14} className={styles.pinLabel}>
                        {p.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          <div className={styles.controls}>
            <button type="button" aria-label="Aproximar" onClick={() => zoomBy(1.6)} disabled={view.k >= MAX_MANUAL_ZOOM}>
              +
            </button>
            <button type="button" aria-label="Afastar" onClick={() => zoomBy(1 / 1.6)} disabled={!zoomedIn}>
              −
            </button>
            <button type="button" aria-label="Ver o mapa inteiro" onClick={resetZoom} disabled={!zoomedIn}>
              ⟲
            </button>
          </div>

          {focusedCountry && (
            <button type="button" className={styles.zoomLabel} onClick={resetZoom}>
              <span aria-hidden>←</span> {focusedCountry.name}
            </button>
          )}

          <div className={styles.legend}>
            <span className={styles.legendSwatch} /> Países com guia
          </div>

          {active && (
            <Link key={active.slug} to={active.link} className={styles.card}>
              {active.image && <img src={active.image} alt="" className={styles.cardImage} />}
              <div className={styles.cardBody}>
                <span className={styles.cardCountry}>
                  {active.flag} {active.country}
                  {active.stayDays && <span className={styles.cardDays}>· {active.stayDays} dias</span>}
                </span>
                <span className={styles.cardName}>{active.name}</span>
                {active.tagline && <span className={styles.cardTagline}>{active.tagline}</span>}
                <span className={styles.cardCta}>Explorar guia →</span>
              </div>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
