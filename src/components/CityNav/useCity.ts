import { useLocation } from '@docusaurus/router';
import { useDocsSidebar } from '@docusaurus/plugin-content-docs/client';
import type { PropSidebarItem, PropSidebarItemCategory } from '@docusaurus/plugin-content-docs';
import { catalogueData } from '@site/src/data/catalogueData';

// A city guide lives at /destinos/<continent>/<region>/<city>/
const CITY_PATH = /\/destinos\/[^/]+\/[^/]+\/[^/]+$/;

export const strip = (path: string) => path.replace(/\/+$/, '');

function findCity(items: PropSidebarItem[], path: string): PropSidebarItemCategory | null {
  for (const item of items) {
    if (item.type !== 'category') continue;
    const href = item.href && strip(item.href);
    if (href && CITY_PATH.test(href) && (path === href || path.startsWith(href + '/'))) return item;
    const found = findCity(item.items, path);
    if (found) return found;
  }
  return null;
}

export type CityContext = {
  category: PropSidebarItemCategory;
  path: string;
  isOverview: boolean;
  destination?: (typeof catalogueData)[number]['categories'][number]['destinations'][number];
  continent?: (typeof catalogueData)[number];
};

/** The city guide the current doc belongs to, or null outside a city guide. */
export function useCity(): CityContext | null {
  const sidebar = useDocsSidebar();
  const { pathname } = useLocation();
  if (!sidebar) return null;
  const path = strip(pathname);
  const category = findCity(sidebar.items, path);
  if (!category) return null;

  const href = strip(category.href!);
  for (const continent of catalogueData) {
    for (const group of continent.categories) {
      for (const destination of group.destinations) {
        if (href.endsWith(strip(destination.link))) {
          return { category, path, isOverview: path === href, destination, continent };
        }
      }
    }
  }
  return { category, path, isOverview: path === href };
}
