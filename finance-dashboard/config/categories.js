/*
 * config/categories.js - category definitions (single source of truth)
 *
 * Purpose: tells the page which categories exist.
 * A category that is not listed here is never dropped and never merged
 * silently: it keeps its raw name, forms a group of its own, and raises an
 * "undefined category" alert at the top of the page.
 *
 * Fields:
 *   name  category name (compared against the data files, ignoring case and spaces)
 *   type  'expense' | 'income'
 *   alias optional array of aliases; a hit resolves to this category
 *
 * Adding a category: append one line, e.g.
 *   { name: 'Transport', type: 'expense' }
 * then reload the page.
 *
 * Every alias written as \uXXXX escapes is the Chinese spelling of that
 * category in the earlier Chinese build, including the old display name, so a
 * ledger exported back then keeps mapping onto the same group. Writing them as
 * escapes keeps this source file pure ASCII.
 */
window.FIN_CATEGORIES = [
  // --- expense ---
  { name: 'Food', type: 'expense', alias: ['food', 'groceries', '\u98DF\u54C1', '\u9910\u996E', '\u5403\u996D'] },
  { name: 'Supplies', type: 'expense', alias: ['supplies', 'consumables', '\u6D88\u8017\u54C1', '\u65E5\u7528\u54C1', '\u8017\u6750'] },
  { name: 'Equipment', type: 'expense', alias: ['equipment', 'hardware', '\u8BBE\u5907', '\u786C\u4EF6', '\u6570\u7801'] },
  { name: 'Investment', type: 'expense', alias: ['investment', '\u6295\u8D44', '\u7406\u8D22\u6295\u5165'] },
  { name: 'Tax', type: 'expense', alias: ['tax', '\u7A0E', '\u7A0E\u8D39'] },
  { name: 'Rent', type: 'expense', alias: ['rent', '\u79DF\u91D1', '\u623F\u79DF'] },

  // --- income ---
  { name: 'Salary', type: 'income', alias: ['salary', 'wage', '\u5DE5\u8D44', '\u85AA\u8D44'] },
  { name: 'Scholarship', type: 'income', alias: ['scholarship', '\u5956\u5B66\u91D1', '\u5956\u52A9'] },
  { name: 'Part-time', type: 'income', alias: ['parttime', 'part-time', '\u517C\u804C', '\u526F\u4E1A'] },
  { name: 'Investment return', type: 'income', alias: ['dividend', 'investment return', '\u7406\u8D22\u6536\u76CA', '\u5229\u606F', '\u5206\u7EA2'] }
];
