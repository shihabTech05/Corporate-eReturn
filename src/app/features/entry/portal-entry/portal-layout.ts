export type PortalServiceId = 'ereturn' | 'psr' | 'etin' | 'trms' | 'etds' | 'etaxservice';
export type GridLayout = 'bento' | 'equal' | 'stacked';

const STACKED_ORDER: readonly PortalServiceId[] = [
  'ereturn',
  'etin',
  'etds',
  'psr',
  'trms',
  'etaxservice',
];

const EQUAL_ORDER: readonly PortalServiceId[] = [
  'etin',
  'ereturn',
  'psr',
  'trms',
  'etds',
  'etaxservice',
];

export function orderServicesForLayout<T extends { id: PortalServiceId }>(
  services: readonly T[],
  layout: GridLayout,
): T[] {
  if (layout === 'bento') return [...services];
  const order = layout === 'stacked' ? STACKED_ORDER : EQUAL_ORDER;
  const byId = new Map(services.map((service) => [service.id, service]));
  return order
    .map((id) => byId.get(id))
    .filter((service): service is T => Boolean(service));
}

export function isBottomRowService(id: PortalServiceId, layout: GridLayout): boolean {
  if (layout === 'stacked') return id === 'trms' || id === 'etaxservice';
  if (layout === 'bento') return id === 'etds' || id === 'etaxservice';
  return false;
}
