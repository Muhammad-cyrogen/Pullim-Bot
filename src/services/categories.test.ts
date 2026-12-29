import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_CATEGORIES, detectCategoryFromList } from './categories.js';

describe('detectCategoryFromList', () => {
  it('detects exact Uzbek and Russian/Cyrillic keywords', () => {
    assert.equal(detectCategoryFromList('taksi', DEFAULT_CATEGORIES)?.slug, 'yolkira');
    assert.equal(detectCategoryFromList('такси юнусобод', DEFAULT_CATEGORIES)?.slug, 'yolkira');
    assert.equal(detectCategoryFromList('kofe latte', DEFAULT_CATEGORIES)?.slug, 'ovqat');
    assert.equal(detectCategoryFromList('daftar va ruchka', DEFAULT_CATEGORIES)?.slug, 'oqish');
    assert.equal(detectCategoryFromList('kvartira ijara', DEFAULT_CATEGORIES)?.slug, 'ijara');
    assert.equal(detectCategoryFromList('kino chipta', DEFAULT_CATEGORIES)?.slug, 'kongilochar');
    assert.equal(detectCategoryFromList('apteka dori', DEFAULT_CATEGORIES)?.slug, 'sogliq');
  });

  it('handles Uzbek suffixes and multi-word keywords', () => {
    assert.equal(detectCategoryFromList('taksiga ketdi', DEFAULT_CATEGORIES)?.slug, 'yolkira');
    assert.equal(detectCategoryFromList("do'kondan narsa", DEFAULT_CATEGORIES)?.slug, 'ovqat');
    assert.equal(detectCategoryFromList('suv puli tolov', DEFAULT_CATEGORIES)?.slug, 'ijara');
  });

  it('falls back to boshqa when no keyword matches', () => {
    assert.equal(detectCategoryFromList('noma lum narsa', DEFAULT_CATEGORIES)?.slug, 'boshqa');
  });
});
