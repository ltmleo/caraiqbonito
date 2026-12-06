import React from 'react';
import DocBreadcrumbs from '@theme-original/DocBreadcrumbs';
import type DocBreadcrumbsType from '@theme/DocBreadcrumbs';
import type { WrapperProps } from '@docusaurus/types';
import CityNav from '@site/src/components/CityNav';
import { useCity } from '@site/src/components/CityNav/useCity';

type Props = WrapperProps<typeof DocBreadcrumbsType>;

// Inside a city guide the section bar replaces the breadcrumb trail.
export default function DocBreadcrumbsWrapper(props: Props) {
  const city = useCity();
  if (city) return <CityNav />;
  return <DocBreadcrumbs {...props} />;
}
