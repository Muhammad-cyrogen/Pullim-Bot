import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatAmount } from '../utils/format.js';
import { parseExpenseText } from './expense-parser.js';

describe('parseExpenseText', () => {
  it('parses title then amount', () => {
    assert.deepEqual(parseExpenseText('kofe 18000'), {
      title: 'kofe',
      amount: 18000,
    });
  });

  it('parses amount then title', () => {
    assert.deepEqual(parseExpenseText('18000 kofe'), {
      title: 'kofe',
      amount: 18000,
    });
  });

  it('parses multi-word titles and spaced amounts', () => {
    assert.deepEqual(parseExpenseText('tushlik osh 35 000'), {
      title: 'tushlik osh',
      amount: 35000,
    });
    assert.deepEqual(parseExpenseText('18,000 kofe latte'), {
      title: 'kofe latte',
      amount: 18000,
    });
  });

  it('parses decimal amounts', () => {
    assert.deepEqual(parseExpenseText('kofe 4.50'), {
      title: 'kofe',
      amount: 4.5,
    });
  });

  it('rejects commands, zero/negative values, and incomplete messages', () => {
    assert.equal(parseExpenseText('/list'), null);
    assert.equal(parseExpenseText('kofe'), null);
    assert.equal(parseExpenseText('18000'), null);
    assert.equal(parseExpenseText('kofe 0'), null);
    assert.equal(parseExpenseText('kofe -5000'), null);
    assert.equal(parseExpenseText('   '), null);
  });
});

describe('formatAmount', () => {
  it('formats integers with spaces and keeps decimals when present', () => {
    assert.equal(formatAmount(18000), '18 000');
    assert.equal(formatAmount('35000.00'), '35 000');
    assert.equal(formatAmount('12.50'), '12.50');
  });
});
