import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateGoalProgress,
  parseGoalCreationText,
  validateCreateGoalInput,
  validateGoalCancel,
  validateGoalDeposit,
  validateGoalWithdraw,
} from './goals.js';

describe('parseGoalCreationText & validateCreateGoalInput', () => {
  it('parses goal title and shorthand amounts', () => {
    assert.deepEqual(parseGoalCreationText('Noutbuk 5 mln'), {
      title: 'Noutbuk',
      targetAmount: 5_000_000,
    });
    assert.deepEqual(parseGoalCreationText('Kurs 800k'), {
      title: 'Kurs',
      targetAmount: 800_000,
    });
    assert.equal(parseGoalCreationText('salom'), null);
    assert.equal(parseGoalCreationText('Noutbuk -5000'), null);
    assert.equal(parseGoalCreationText('Noutbuk 0'), null);
  });

  it('validates title length and positive target amount', () => {
    assert.equal(validateCreateGoalInput('A', 100_000).ok, false);
    assert.equal(validateCreateGoalInput('Telefon', 0).ok, false);
    assert.equal(validateCreateGoalInput('Telefon', -1000).ok, false);
    assert.equal(validateCreateGoalInput('Telefon', 3_000_000).ok, true);
  });
});

describe('calculateGoalProgress', () => {
  it('computes percentages, remaining amounts, and completion flag', () => {
    const half = calculateGoalProgress(500_000, 1_000_000);
    assert.equal(half.percentage, 50);
    assert.equal(half.remainingAmount, 500_000);
    assert.equal(half.isCompleted, false);
    assert.equal(half.progressBar, '▓▓▓▓▓░░░░░');

    const done = calculateGoalProgress(1_000_000, 1_000_000);
    assert.equal(done.percentage, 100);
    assert.equal(done.remainingAmount, 0);
    assert.equal(done.isCompleted, true);
    assert.equal(done.progressBar, '▓▓▓▓▓▓▓▓▓▓');
  });
});

describe('validateGoalDeposit', () => {
  it('rejects deposit exceeding available monthly balance or non-positive amounts', () => {
    const goal = { status: 'active' as const, savedAmount: 200_000, targetAmount: 1_000_000 };

    const tooMuch = validateGoalDeposit(350_000, 300_000, goal, 'UZS');
    assert.equal(tooMuch.ok, false);
    if (!tooMuch.ok) {
      assert.equal(tooMuch.code, 'INSUFFICIENT_BALANCE');
      assert.match(tooMuch.error, /300 000 so'm/);
    }

    const negativeBalance = validateGoalDeposit(50_000, -10_000, goal, 'UZS');
    assert.equal(negativeBalance.ok, false);

    const zeroAmount = validateGoalDeposit(0, 300_000, goal, 'UZS');
    assert.equal(zeroAmount.ok, false);
  });

  it('marks goal as completed when saved reaches 100%', () => {
    const goal = { status: 'active' as const, savedAmount: 800_000, targetAmount: 1_000_000 };

    const res = validateGoalDeposit(200_000, 500_000, goal, 'UZS');
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.newSavedAmount, 1_000_000);
      assert.equal(res.data.willComplete, true);
    }

    const completedGoal = { status: 'completed' as const, savedAmount: 1_000_000, targetAmount: 1_000_000 };
    assert.equal(validateGoalDeposit(10_000, 500_000, completedGoal).ok, false);
  });
});

describe('validateGoalWithdraw & validateGoalCancel', () => {
  it('validates withdrawal within saved amount only', () => {
    const goal = { status: 'active' as const, savedAmount: 250_000 };

    const tooMuch = validateGoalWithdraw(300_000, goal, 'UZS');
    assert.equal(tooMuch.ok, false);
    if (!tooMuch.ok) {
      assert.equal(tooMuch.code, 'EXCEEDS_SAVED');
    }

    const ok = validateGoalWithdraw(100_000, goal, 'UZS');
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.data.newSavedAmount, 150_000);
    }

    const empty = validateGoalWithdraw(10_000, { status: 'active', savedAmount: 0 });
    assert.equal(empty.ok, false);
  });

  it('supports cancelling with refund to balance or closing without refund', () => {
    const goal = { status: 'active' as const, savedAmount: 400_000 };

    const withRefund = validateGoalCancel(goal, true);
    assert.equal(withRefund.ok, true);
    if (withRefund.ok) {
      assert.equal(withRefund.data.refundAmount, 400_000);
      assert.equal(withRefund.data.nextSavedAmount, 0);
    }

    const withoutRefund = validateGoalCancel(goal, false);
    assert.equal(withoutRefund.ok, true);
    if (withoutRefund.ok) {
      assert.equal(withoutRefund.data.refundAmount, 0);
      assert.equal(withoutRefund.data.nextSavedAmount, 400_000);
    }

    const alreadyCancelled = validateGoalCancel({ status: 'cancelled', savedAmount: 0 }, true);
    assert.equal(alreadyCancelled.ok, false);
  });
});
