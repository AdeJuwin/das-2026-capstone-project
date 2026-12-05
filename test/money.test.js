import {InputMoney} from '../src/domain/money.js';
import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

describe('InputMoney', () => {
    it('keeps the amount to two decimal places', () => {
        assert.strictEqual(InputMoney(100), 'NGN 1.00');
        assert.strictEqual(InputMoney(0), 'NGN 0.00');
        assert.strictEqual(InputMoney(12345), 'NGN 123.45');
    });

    it('throws an error for negative amounts', () => {
        assert.throws(() => InputMoney(-1), {
            message: 'amount must be a non-negative integer'
        });
    });
});