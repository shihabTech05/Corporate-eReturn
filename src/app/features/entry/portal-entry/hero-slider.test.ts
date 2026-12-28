import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_SLIDES, HERO_SLIDE_INTERVAL_MS, nextHeroSlideIndex } from './hero-slider';

test('hero slider defines all five landmarks in order with image assets', () => {
  assert.equal(HERO_SLIDES.length, 5);
  assert.deepEqual(
    HERO_SLIDES.map((slide) => slide.id),
    ['parliament', 'martyrs-memorial', 'shahid-minar', 'nbr-building', 'ahsan-manzil'],
  );
  for (const slide of HERO_SLIDES) {
    assert.ok(slide.image.startsWith('assets/images/'));
  }
  assert.ok(HERO_SLIDE_INTERVAL_MS >= 3000 && HERO_SLIDE_INTERVAL_MS <= 5000);
});

test('nextHeroSlideIndex advances sequentially and wraps around safely', () => {
  assert.equal(nextHeroSlideIndex(0, 5), 1);
  assert.equal(nextHeroSlideIndex(3, 5), 4);
  assert.equal(nextHeroSlideIndex(4, 5), 0);
  assert.equal(nextHeroSlideIndex(-1, 5), 0);
  assert.equal(nextHeroSlideIndex(0, 0), 0);
});
