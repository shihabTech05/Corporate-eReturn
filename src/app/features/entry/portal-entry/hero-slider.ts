export interface HeroSlide {
  readonly id: string;
  readonly label: string;
  readonly image: string;
}

export const HERO_SLIDE_INTERVAL_MS = 4000;

export const HERO_SLIDES: readonly HeroSlide[] = [
  {
    id: 'parliament',
    label: 'National Parliament House',
    image: 'assets/images/parliament_watercolor_hero_1798436742454.jpg',
  },
  {
    id: 'martyrs-memorial',
    label: 'Jatiyo Sriti Shoudho',
    image: 'assets/images/martyrs_memorial_hero_1798449832530.jpg',
  },
  {
    id: 'shahid-minar',
    label: 'Shahid Minar',
    image: 'assets/images/shahid_minar_hero_1798449832161.jpg',
  },
  {
    id: 'nbr-building',
    label: 'NBR Building',
    image: 'assets/images/nbr_building_hero_v2_1798450768372.jpg',
  },
  {
    id: 'ahsan-manzil',
    label: 'Ahsan Manzil',
    image: 'assets/images/ahsan_manzil_hero_1798449835046.jpg',
  },
];

export function nextHeroSlideIndex(currentIndex: number, slideCount: number): number {
  if (slideCount <= 0) return 0;
  const normalized = Number.isFinite(currentIndex) ? Math.trunc(currentIndex) : 0;
  return (((normalized + 1) % slideCount) + slideCount) % slideCount;
}
