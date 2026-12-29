import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatAmount, formatCurrency } from '../utils/format.js';
import {
  DEFAULT_INCOME_TITLE,
  hasNonPositiveAmountHint,
  parseAmountOnly,
  parseExpenseText,
  parseIncomeInput,
  parseIncomeText,
} from './expense-parser.js';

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

  it('parses shorthand k, ming, m, mln formats', () => {
    assert.deepEqual(parseExpenseText('taksi 15k'), {
      title: 'taksi',
      amount: 15000,
    });
    assert.deepEqual(parseExpenseText('15K taksi'), {
      title: 'taksi',
      amount: 15000,
    });
    assert.deepEqual(parseExpenseText('lavash 25 ming'), {
      title: 'lavash',
      amount: 25000,
    });
    assert.deepEqual(parseExpenseText('25.5 ming tushlik osh'), {
      title: 'tushlik osh',
      amount: 25500,
    });
    assert.deepEqual(parseExpenseText('ijara 1.5 mln'), {
      title: 'ijara',
      amount: 1500000,
    });
    assert.deepEqual(parseExpenseText('1.2m kontrakt'), {
      title: 'kontrakt',
      amount: 1200000,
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

describe('parseAmountOnly', () => {
  it('parses standalone numeric and shorthand amounts', () => {
    assert.equal(parseAmountOnly('18000'), 18000);
    assert.equal(parseAmountOnly('15k'), 15000);
    assert.equal(parseAmountOnly('25 ming'), 25000);
    assert.equal(parseAmountOnly('1.5 mln'), 1500000);
    assert.equal(parseAmountOnly('kofe'), null);
    assert.equal(parseAmountOnly('0'), null);
  });
});

describe('parseIncomeText & parseIncomeInput', () => {
  it('parses +amount title, +title amount, and standalone +amount', () => {
    assert.deepEqual(parseIncomeText('+150000 stipendiya'), {
      title: 'stipendiya',
      amount: 150000,
    });
    assert.deepEqual(parseIncomeText('+150k freelance'), {
      title: 'freelance',
      amount: 150000,
    });
    assert.deepEqual(parseIncomeText('+stipendiya 250 ming'), {
      title: 'stipendiya',
      amount: 250000,
    });
    assert.deepEqual(parseIncomeText('+150 000'), {
      title: DEFAULT_INCOME_TITLE,
      amount: 150000,
    });
  });

  it('rejects invalid, zero, negative, or non-plus income messages', () => {
    assert.equal(parseIncomeText('150000 stipendiya'), null);
    assert.equal(parseIncomeText('+0 stipendiya'), null);
    assert.equal(parseIncomeText('+-5000 stipendiya'), null);
    assert.equal(parseIncomeText('+salom'), null);
    assert.equal(parseIncomeText('+'), null);
  });

  it('accepts interactive income inputs with or without leading plus', () => {
    assert.deepEqual(parseIncomeInput('150000 stipendiya'), {
      title: 'stipendiya',
      amount: 150000,
    });
    assert.deepEqual(parseIncomeInput('200k'), {
      title: DEFAULT_INCOME_TITLE,
      amount: 200000,
    });
    assert.equal(parseIncomeInput('salom'), null);
    assert.equal(parseIncomeInput('-5000'), null);
  });
});

describe('hasNonPositiveAmountHint', () => {
  it('detects negative and zero amount attempts while ignoring normal text', () => {
    assert.equal(hasNonPositiveAmountHint('kofe -5000'), true);
    assert.equal(hasNonPositiveAmountHint('kofe 0'), true);
    assert.equal(hasNonPositiveAmountHint('-15000'), true);
    assert.equal(hasNonPositiveAmountHint('salom'), false);
    assert.equal(hasNonPositiveAmountHint('kofe 18000'), false);
  });
});

describe('formatAmount & formatCurrency', () => {
  it('formats integers with spaces, keeps decimals, and handles negative values cleanly', () => {
    assert.equal(formatAmount(18000), '18 000');
    assert.equal(formatAmount('35000.00'), '35 000');
    assert.equal(formatAmount('12.50'), '12.50');
    assert.equal(formatAmount(-5000), '-5 000');
    assert.equal(formatAmount(-0), '0');
    assert.equal(formatCurrency(-5000, 'UZS'), "-5 000 so'm");
    assert.equal(formatCurrency(-12.5, 'USD'), '-$12.50');
  });
});
