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
const MAX_MANUAL_ZOOM = 20; // enough to pull apart Vienna and Bratislava (55 km)
const DRAG_THRESHOLD = 5; // px moved before a press becomes a drag
const PIN_GAP = 18; // pins closer than this (screen px) are drawn as one numbered cluster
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

/** What the map is zoomed on: a region tab, a country that was clicked, or a cluster of pins */
type Focus =
  | { kind: 'region'; slug: string }
  | { kind: 'country'; id: string }
  | { kind: 'pins'; slugs: string[] };

function pointsBox(points: { x: number; y: number }[], pad: number): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return [
    [Math.min(...xs) - pad, Math.min(...ys) - pad],
    [Math.max(...xs) + pad, Math.max(...ys) + pad],
  ];
}

/** Zoom transform that frames `box` inside `area`, keeping `margin` SVG units clear. */
function frame([[x0, y0], [x1, y1]]: Box, area: Area, margin: number, maxZoom = MAX_ZOOM): View {
  const w = area.x1 - area.x0 - 2 * margin;
  const h = area.y1 - area.y0 - 2 * margin;
  const k = Math.min(maxZoom, w / (x1 - x0), h / (y1 - y0));
  return {
    k,
    x: (area.x0 + area.x1) / 2 - k * ((x0 + x1) / 2),
    y: (area.y0 + area.y1) / 2 - k * ((y0 + y1) / 2) + margin * 0.3, // room for labels above pins
  };
}

type Cluster = { key: string; pins: Pin[]; x: number; y: number };

/** Groups pins that would overlap on screen at `pxPerUnit`, so each group is drawn as one marker. */
function cluster(pins: Pin[], pxPerUnit: number): Cluster[] {
  const left = [...pins];
  const clusters: Cluster[] = [];
  while (left.length) {
    const group = [left.shift()!];
    // Grow the group until no remaining pin is close to any member
    for (let added = true; added; ) {
      added = false;
      for (let i = left.length - 1; i >= 0; i--) {
        if (group.some((g) => Math.hypot(g.x - left[i].x, g.y - left[i].y) * pxPerUnit < PIN_GAP)) {
          group.push(left.splice(i, 1)[0]);
          added = true;
        }
      }
    }
    clusters.push({
      key: group.map((p) => p.slug).join('+'),
      pins: group,
      x: group.reduce((sum, p) => sum + p.x, 0) / group.length,
      y: group.reduce((sum, p) => sum + p.y, 0) / group.length,
    });
  }
  return clusters;
}

type Label = { x: number; y: number; anchor: 'start' | 'middle' | 'end' };

/**
 * Picks a spot next to each single pin (above, below, right, left) where its name doesn't
 * cover another name or marker. Positions are in screen px relative to the pin.
 */
function placeLabels(markers: { key: string; name?: string; x: number; y: number; r: number }[], priority: string | undefined) {
  const boxes: { x0: number; y0: number; x1: number; y1: number }[] = markers.map((m) => ({
    x0: m.x - m.r,
    y0: m.y - m.r,
    x1: m.x + m.r,
    y1: m.y + m.r,
  }));
  const overlaps = (b: (typeof boxes)[number], self: number) =>
    boxes.some((o, i) => i !== self && b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
  const labels = new Map<string, Label>();
  // The selected pin chooses first, so it always gets a label
  const order = markers
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => m.name)
    .sort((a, b) => Number(b.m.key === priority) - Number(a.m.key === priority));
  for (const { m, i } of order) {
    const w = m.name!.length * 6.8 + 4;
    const candidates: (Label & { box: (typeof boxes)[number] })[] = [
      { x: 0, y: -13, anchor: 'middle', box: { x0: m.x - w / 2, y0: m.y - 25, x1: m.x + w / 2, y1: m.y - 9 } },
      { x: 0, y: 22, anchor: 'middle', box: { x0: m.x - w / 2, y0: m.y + 9, x1: m.x + w / 2, y1: m.y + 25 } },
      { x: 11, y: 4, anchor: 'start', box: { x0: m.x + 9, y0: m.y - 8, x1: m.x + 11 + w, y1: m.y + 8 } },
      { x: -11, y: 4, anchor: 'end', box: { x0: m.x - 11 - w, y0: m.y - 8, x1: m.x - 9, y1: m.y + 8 } },
    ];
    const free = candidates.find((c) => !overlaps(c.box, i)) ?? (m.key === priority ? candidates[0] : undefined);
    if (free) {
      labels.set(m.key, { x: free.x, y: free.y, anchor: free.anchor });
      boxes.push(free.box);
    }
  }
  return labels;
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
  const regions = useMemo(() => catalogueData.map((c) => ({ slug: c.slug, name: c.continent })), []);

  const [focus, setFocus] = useState<Focus>({ kind: 'region', slug: 'mundo' });
  const [manual, setManual] = useState<View | null>(null); // after +/−, dragging or pinching
  const [activeSlug, setActiveSlug] = useState<string>(pins[0]?.slug);
  const active = pins.find((p) => p.slug === activeSlug);

  // Rendered size of the SVG. On phones it is taller than the viewBox ratio and
  // cropped at the sides (preserveAspectRatio="slice"); the card sits below the map.
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: WIDTH, h: HEIGHT });
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const observer = new ResizeObserver(() => setSize({ w: svg.clientWidth, h: svg.clientHeight }));
    observer.observe(svg);
    setCoarse(window.matchMedia('(pointer: coarse)').matches);
    return () => observer.disconnect();
  }, []);

  const compact = size.w <= 720;
  const scale = Math.max(size.w / WIDTH, size.h / HEIGHT); // screen px per SVG unit
  const visible = useMemo(() => {
    const w = size.w / scale;
    const h = size.h / scale;
    return { x0: (WIDTH - w) / 2, y0: (HEIGHT - h) / 2, w, h };
  }, [size, scale]);
  // On wide screens the card floats over the left of the map, so framing keeps clear of it
  const area = useMemo<Area>(
    () => ({
      x0: visible.x0 + (compact ? 0 : visible.w * 0.34),
      x1: visible.x0 + visible.w,
      y0: visible.y0,
      y1: visible.y0 + visible.h,
    }),
    [visible, compact],
  );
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
    if (focus.kind === 'pins') {
      // Zoom just far enough for the clustered pins to come apart
      const group = pins.filter((p) => focus.slugs.includes(p.slug));
      return frame(pointsBox(group, 2), area, margin * 2, MAX_MANUAL_ZOOM);
    }
    return homeView;
  }, [focus, countries, pins, area, margin, homeView]);

  const view = manual ?? focusView;
  const zoomedIn = manual !== null || !(focus.kind === 'region' && focus.slug === 'mundo');

  /** Keeps the map covering the frame while panning */
  function clamp(v: View): View {
    const k = Math.min(MAX_MANUAL_ZOOM, Math.max(homeView.k, v.k));
    const fit = (pos: number, span: number, v0: number, vSpan: number) =>
      span <= vSpan ? v0 + (vSpan - span) / 2 : Math.min(v0, Math.max(v0 + vSpan - span, pos));
    return { k, x: fit(v.x, WIDTH * k, visible.x0, visible.w), y: fit(v.y, HEIGHT * k, visible.y0, visible.h) };
  }

  /** Zoom by `factor` around `centre` (SVG units), keeping that point in place */
  function zoomAround(from: View, factor: number, [cx, cy]: [number, number]): View {
    const k = Math.min(MAX_MANUAL_ZOOM, Math.max(homeView.k, from.k * factor));
    return { k, x: cx - ((cx - from.x) * k) / from.k, y: cy - ((cy - from.y) * k) / from.k };
  }

  const zoomBy = (factor: number) =>
    setManual(clamp(zoomAround(view, factor, [(area.x0 + area.x1) / 2, (area.y0 + area.y1) / 2])));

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

  // ── Gestures ────────────────────────────────────────────────────────
  // Mouse: drag to pan once zoomed in. Touch: one finger always scrolls the page
  // (touch-action: pan-x pan-y); two fingers pinch and move the map.
  // A press that moved is not a click, so it neither zooms nor selects.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    view: View;
    start: { x: number; y: number }; // mouse start, or the two fingers' midpoint
    distance: number; // between the two fingers; 0 for the mouse
    moved: boolean;
  } | null>(null);
  const movedRef = useRef(false);
  const [dragging, setDragging] = useState(false);

  /** Screen point → SVG units (before the zoom transform) */
  function toSvg(clientX: number, clientY: number): [number, number] {
    const rect = svgRef.current!.getBoundingClientRect();
    return [visible.x0 + (clientX - rect.left) / scale, visible.y0 + (clientY - rect.top) / scale];
  }

  function fingers() {
    const [a, b] = [...pointers.current.values()];
    return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, distance: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) movedRef.current = false;
    if (e.pointerType === 'mouse') {
      if (e.button === 0) gesture.current = { view, start: { x: e.clientX, y: e.clientY }, distance: 0, moved: false };
    } else if (pointers.current.size === 2) {
      const { mid, distance } = fingers();
      gesture.current = { view, start: mid, distance: Math.max(distance, 1), moved: false };
    }
  }

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;

    if (g.distance > 0) {
      if (pointers.current.size < 2) return;
      const { mid, distance } = fingers();
      // Keep the map point that was under the fingers under them, at the new zoom
      const [sx, sy] = toSvg(g.start.x, g.start.y);
      const [mx, my] = toSvg(mid.x, mid.y);
      const zoomed = zoomAround(g.view, distance / g.distance, [sx, sy]);
      g.moved = true;
      movedRef.current = true;
      setDragging(true);
      setManual(clamp({ ...zoomed, x: zoomed.x + (mx - sx), y: zoomed.y + (my - sy) }));
      return;
    }

    if (!zoomedIn) return;
    const dx = e.clientX - g.start.x;
    const dy = e.clientY - g.start.y;
    if (!g.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!g.moved) {
      g.moved = true;
      movedRef.current = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setManual(clamp({ k: g.view.k, x: g.view.x + dx / scale, y: g.view.y + dy / scale }));
  }

  function onPointerEnd(e: React.PointerEvent<SVGSVGElement>) {
    pointers.current.delete(e.pointerId);
    if (gesture.current && (gesture.current.distance === 0 || pointers.current.size < 2)) {
      gesture.current = null;
      setDragging(false);
    }
  }

  const wasGesture = () => movedRef.current;

  const focusedCountry = focus.kind === 'country' ? countries.find((c) => c.id === focus.id) : undefined;

  // Pins and labels keep a constant on-screen size whatever the zoom or screen width
  const pxPerUnit = view.k * scale;
  const clusters = useMemo(() => cluster(pins, pxPerUnit), [pins, pxPerUnit]);
  // Names are drawn once zoomed in (or on a phone, where the default view is already framed);
  // in the desktop world view only the selected pin is named, to keep it calm
  const showNames = compact || view.k > homeView.k * 1.4;
  const labels = useMemo(
    () =>
      placeLabels(
        clusters.map((c) => ({
          key: c.key,
          name: c.pins.length === 1 && (showNames || c.key === activeSlug) ? c.pins[0].name : undefined,
          x: c.x * pxPerUnit,
          y: c.y * pxPerUnit,
          r: c.pins.length > 1 ? 12 : 7,
        })),
        activeSlug,
      ),
    [clusters, pxPerUnit, showNames, activeSlug],
  );

  function selectPin(p: Pin) {
    setActiveSlug(p.slug);
  }

  function openCluster(c: Cluster) {
    if (!c.pins.some((p) => p.slug === activeSlug)) setActiveSlug(c.pins[0].slug);
    setManual(null);
    setFocus({ kind: 'pins', slugs: c.pins.map((p) => p.slug) });
  }

  const countryCount = visitedIsos.size;
  const continentCount = new Set(pins.map((p) => p.continent)).size;

  return (
    <section className={styles.mapHero}>
      <div className={styles.inner}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Por onde a gente já passou</h1>
          <p className={styles.subtitle}>
            Guias com história, o que ver, o que comer e as curiosidades de cada lugar. Toque num país pintado
            para começar.
          </p>
          <p className={styles.stats}>
            {pins.length} guias · {countryCount} países · {continentCount} continentes
          </p>

          <div className={styles.tabs} role="tablist" aria-label="Região do mapa">
            {[{ slug: 'mundo', name: 'Mundo' }, ...regions].map((r) => {
              const selected = focus.kind === 'region' && focus.slug === r.slug && !manual;
              return (
                <button
                  key={r.slug}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={selected ? styles.tabActive : styles.tab}
                  onClick={() => focusOn({ kind: 'region', slug: r.slug })}>
                  {r.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.mapFrame}>
          <div className={styles.viewport}>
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
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              onKeyDown={(e) => e.key === 'Escape' && resetZoom()}
              onClick={() => {
                // Clicking the sea zooms back out
                if (!wasGesture() && zoomedIn) resetZoom();
              }}>
              <g
                className={styles.zoomLayer}
                style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
                <path d={sphere} className={styles.sea} />
                <path d={graticule} className={styles.graticule} />

                {countries.map((c) => {
                  const visited = visitedIsos.has(c.id);
                  const isFocused = focusedCountry?.id === c.id;
                  const isActive = active?.isoCode === c.id;
                  return (
                    <path
                      key={c.id}
                      d={c.d}
                      className={[
                        visited ? styles.countryVisited : styles.country,
                        isActive && styles.countryActive,
                        isFocused && styles.countryFocused,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (wasGesture()) return;
                        // A second click on the zoomed country zooms back out
                        if (isFocused && !manual) resetZoom();
                        else zoomToCountry(c.id);
                      }}>
                      <title>{c.name}</title>
                    </path>
                  );
                })}

                {clusters.map((c) => {
                  const single = c.pins.length === 1 ? c.pins[0] : undefined;
                  const isActive = c.pins.some((p) => p.slug === activeSlug);
                  const label = labels.get(c.key);
                  const activate = () => (single ? selectPin(single) : openCluster(c));
                  return (
                    <g
                      key={c.key}
                      className={styles.pinLayer}
                      style={{ transform: `translate(${c.x}px, ${c.y}px) scale(${1 / pxPerUnit})` }}>
                      <g
                        className={isActive ? styles.pinActive : styles.pin}
                        tabIndex={0}
                        role="button"
                        aria-label={
                          single
                            ? `${single.name}, ${single.country}`
                            : `${c.pins.length} destinos: ${c.pins.map((p) => p.name).join(', ')}. Aproximar`
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!wasGesture()) activate();
                        }}
                        onMouseEnter={single ? () => selectPin(single) : undefined}
                        onFocus={single ? () => selectPin(single) : undefined}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            activate();
                          }
                        }}>
                        <circle r={20} className={styles.pinHit} />
                        {single ? (
                          <circle r={isActive ? 7.5 : 5.5} className={styles.pinDot} />
                        ) : (
                          <>
                            <circle r={11} className={styles.clusterDot} />
                            <text y={4} className={styles.clusterCount}>
                              {c.pins.length}
                            </text>
                          </>
                        )}
                        {single && label && (
                          <text x={label.x} y={label.y} textAnchor={label.anchor} className={styles.pinLabel}>
                            {single.name}
                          </text>
                        )}
                      </g>
                    </g>
                  );
                })}
              </g>
            </svg>

            {(focusedCountry || focus.kind === 'pins') && (
              <button type="button" className={styles.back} onClick={resetZoom}>
                ← {focusedCountry ? focusedCountry.name : 'Mapa inteiro'}
              </button>
            )}

            <div className={styles.controls}>
              <button type="button" aria-label="Aproximar" onClick={() => zoomBy(1.6)} disabled={view.k >= MAX_MANUAL_ZOOM}>
                +
              </button>
              <button type="button" aria-label="Afastar" onClick={() => zoomBy(1 / 1.6)} disabled={!zoomedIn}>
                −
              </button>
            </div>
          </div>

          {coarse && (
            <p className={styles.hint}>
              {zoomedIn ? 'Use dois dedos para mover e aproximar o mapa.' : 'Toque num país para aproximar.'}
            </p>
          )}

          {active && (
            <Link key={active.slug} to={active.link} className={styles.card}>
              {active.image && (
                <img
                  src={active.image}
                  alt=""
                  className={styles.cardImage}
                  onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
                />
              )}
              <span className={styles.cardBody}>
                <span className={styles.cardMeta}>
                  {active.flag} {active.country}
                  {active.stayDays && <> · {active.stayDays} dias</>}
                </span>
                <span className={styles.cardName}>{active.name}</span>
                {active.tagline && <span className={styles.cardTagline}>{active.tagline}</span>}
                <span className={styles.cardCta}>Ler o guia →</span>
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
