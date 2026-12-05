/*
 * data/sample.js - built-in sample data (fictional)
 *
 * Purpose: the page has something to show when it is opened by double-clicking,
 * without importing any file. The content is identical to data/sample.md.
 *
 * Upkeep:
 *   - to view your own data: pick your .md / .txt with the "Import file" button,
 *     nothing here needs to change
 *   - to change the default sample: edit sample.md and this file together, keeping
 *     the two identical
 *
 * This file holds no real personal information, account numbers, keys or local paths.
 */
window.FIN_SAMPLE_TEXT = `# Sample finance data (fictional, for demonstration only)

Every figure and note below is invented. The file contains no real personal
information, account numbers, keys or local paths.

## Format

- Two notations are supported and may be mixed inside one file: Markdown tables and free-form lines
- Amount: a positive number or a leading + means income; a negative number, a leading -, or (35.50) means expense
- If a "Type" column is present (or income / expense appears inline), it decides the direction and the amount may be written positive
- Dates: YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD and the CJK year/month/day form are all accepted
- Heading lines starting with #, quoted lines starting with >, <!-- --> comments and blank lines are ignored
- A line that cannot be parsed is never dropped: the page reports line number, raw text and reason

## 2026-09

| Date | Category | Type | Amount | Note |
| --- | --- | --- | --- | --- |
| 2026-09-01 | Salary | income | 12000.00 | September pay |
| 2026-09-02 | Rent | expense | 1500.00 | Monthly rent |
| 2026-09-05 | Food | expense | 236.40 | Supermarket run |
| 2026-09-06 | Part-time | income | 1200.00 | Weekend project |
| 2026-09-09 | Equipment | expense | 1180.00 | Back-to-term purchases |
| 2026-09-12 | Food | expense | 318.00 | Canteen and takeaway |
| 2026-09-15 | Investment | expense | 1000.00 | Index fund, monthly |
| 2026-09-18 | Supplies | expense | 268.90 | Household goods |
| 2026-09-20 | Tax | expense | 165.30 | Withheld on freelance pay |
| 2026-09-24 | Investment return | income | 180.00 | Fund distribution |
| 2026-09-27 | Food | expense | 308.00 | Group dinner |

2026-09-08 Transport -96.00 Metro and bus
2026-09-21 Medical -240.00 Health check

## 2026-10

| Date | Category | Type | Amount | Note |
| --- | --- | --- | --- | --- |
| 2026-10-01 | Salary | income | 12000.00 | October pay |
| 2026-10-02 | Rent | expense | 1500.00 | Monthly rent |
| 2026-10-06 | Food | expense | 412.50 | Supermarket run |
| 2026-10-08 | Part-time | income | 1500.00 | Weekend project |
| 2026-10-11 | Equipment | expense | 460.00 | Keyboard and cables |
| 2026-10-14 | Food | expense | 286.00 | Canteen and takeaway |
| 2026-10-15 | Investment | expense | 1000.00 | Index fund, monthly |
| 2026-10-19 | Supplies | expense | 312.00 | Household goods |
| 2026-10-21 | Tax | expense | 168.00 | Withheld on freelance pay |
| 2026-10-25 | Investment return | income | 205.00 | Fund distribution |
| 2026-10-28 | Food | expense | 236.00 | Group dinner |

2026/10/09 Transport -132.00 Metro and taxi
2026-10-23 Entertainment -180.00 Concert ticket

## 2026-11

| Date | Category | Type | Amount | Note |
| --- | --- | --- | --- | --- |
| 2026-11-01 | Salary | income | 12000.00 | November pay |
| 2026-11-02 | Rent | expense | 1500.00 | Monthly rent |
| 2026-11-04 | Food | expense | 388.80 | Supermarket run |
| 2026-11-07 | Part-time | income | 1350.00 | Weekend project |
| 2026-11-10 | Equipment | expense | 265.00 | Portable hard drive |
| 2026-11-13 | Food | expense | 342.00 | Canteen and takeaway |
| 2026-11-15 | Investment | expense | 1200.00 | Index fund, monthly |
| 2026-11-18 | Supplies | expense | 289.00 | Household goods |
| 2026-11-20 | Tax | expense | 172.50 | Withheld on freelance pay |
| 2026-11-22 | Scholarship | income | 3000.00 | Term scholarship |
| 2026-11-25 | Investment return | income | 192.00 | Fund distribution |
| 2026-11-28 | Food | expense | 282.00 | Group dinner |

2026-11-06 Transport -108.00 Metro and taxi
2026-11-17 Medical -86.00 Pharmacy

<!-- The next two lines are deliberately broken, to demonstrate the parse warnings;
     delete them when you write your own data -->

2026-13-45 Food -20.00 Date does not exist
2026-11-08 Food Amount missing
`;
