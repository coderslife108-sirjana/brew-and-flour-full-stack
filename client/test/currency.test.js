import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { formatCurrency } from '../src/currency.js'

describe('formatCurrency', () => {
  it('formats the amount with the configured currency', () => {
    const formatted = formatCurrency(1250, 'USD')
    assert.match(formatted, /1,250/)
    assert.match(formatted, /\$/)
  })

  it('rejects invalid ISO currency codes rather than showing a misleading value', () => {
    assert.throws(() => formatCurrency(12, 'not-a-currency'), RangeError)
  })
})
