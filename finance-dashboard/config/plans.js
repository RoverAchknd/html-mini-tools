/*
 * config/plans.js - planned amounts (budget) configuration
 * =====================================================
 * Planned amounts can be supplied through two channels, and they stack:
 *
 * Channel A: edit this file (recommended, suitable for long-term upkeep and Git)
 *   - plans.default          default planned amount for every calendar month
 *   - plans.months['YYYY-MM'] override for a given month; months not listed fall back to default
 *   - write the absolute value of the planned expense / income per month for that category,
 *     without a sign
 *   - null or a deleted line means "no plan for this category"; the page shows "not set"
 *
 * Channel B: edit inside the page (temporary adjustment)
 *   - the "Planned amounts" panel edits and saves any month, any category
 *   - saved values live in this browser's localStorage and take priority over this file
 *   - the panel can export plans.js to write the current values back, and clear the page
 *     overrides to restore this file
 *
 * Precedence, highest first:
 *   page override (month) > page override (default) > this file (month) > this file (default)
 *
 * This file holds no real personal information; every figure is a fictional example.
 */

// Currency symbol: U+00A5 (YEN SIGN) written as an escape to keep the file ASCII.
window.FIN_PLANS = {
  // currency symbol used in labels and tables
  currency: '\u00A5',

  // default planned amount per month (unit: currency above)
  default: {
    'Food': 900,
    'Supplies': 300,
    'Equipment': 500,
    'Investment': 1000,
    'Tax': 200,
    'Rent': 1500,
    'Salary': 12000,
    'Scholarship': 0,
    'Part-time': 1500,
    'Investment return': 200
  },

  // per-month overrides (only list the categories that differ from default)
  months: {
    '2026-09': { 'Equipment': 1200 },   // back-to-term purchases
    '2026-10': { 'Equipment': 500 },
    '2026-11': { 'Equipment': 300, 'Food': 1000 }
  }
};
