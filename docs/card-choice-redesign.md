# Card choice redesign

## Product decision

The default journey favors a card people can keep using without reorganizing their spending.
Maximum picking rates remain a short acquisition section, explicitly tied to the required
spend and conditions. They are not personalized predictions or measured popularity.

The main comparison uses monthly net benefit after annual fee, recurring qualifying spend,
and concrete maintenance conditions. There is no opaque weighted recommendation score.
Easy mode selects cards with an unrestricted domestic base reward and no performance minimum.
Lifestyle mode ranks all eligible cards by the same actual input budget and net benefit.
A conditional card shows its incremental monthly benefit over the best eligible easy card
only when that baseline exists.

## Calculation boundaries

- Calculation and source metadata stay in server modules; the browser receives public results.
- No assumed share of weekend, night, or branded spending is assigned in the new flow.
- Users explicitly choose merchants, eligible timing, payment count and automatic payment.
- Unassigned money is general domestic spending; amounts are never increased to reach a threshold.
- Monthly category amounts are divided into the user's stated number of different-day payments.
- Unknown merchant eligibility is not automatically granted.
- Existing tier, category, shared cap and performance-weight rules remain the calculation engine.
- Gross rewards cannot be negative. Net and rate are signed, not floored. The monthly
  rate is 100 * (gross - annual fee / 12) / all payments. The annual amount uses this
  month plus eleven repeats of the current pattern with one annual fee.
- The maximum tab replays individual examples in lib/card-examples.ts, not a proof of
  optimality. Only the personal tab compares identical spending across products.
- On 2026-12-12 the executable catalog covers twelve products. Retire LOCA LIKIT 1.2.
  Keep unreviewed historical records separate. Review new terms before changing the rules.
- Daily/merchant restrictions not fully represented in the existing engine and varying transaction
  amounts still limit precision. The result is an estimate from stated conditions, not a guarantee.

## Research

Picking rate definition: https://cardtyranno.com/picking-method
Use the issuer links in data/verified-cards.ts and data/additional-cards.ts. For the
two LOCA LIKIT cards the public reference shows standard rates alongside events.
Exclude the promotional rewards. For exclusions see the issuer detail pages:
https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15835-A15835
https://www.lottecard.co.kr/app/LPCDADB_V100.lc?vtCdKndC=P15830-A15830

Run npm run collect:issuers to archive dated snapshots locally in data/raw/issuers.
The manifest indexes source URLs, hashes, card IDs and candidate passages.
Text extraction is not automatic validation. Reconcile manually with terms and
issuer notices, including any product withdrawals. Never publish raw files.
Run npm run collect:assets to refresh card art from issuer image URLs.

## Campaign art

The December dior.md guide supplies layout and typography only. Art direction for
public/brand/campaign.webp, public/brand/wallet-mobile.webp and public/brand/wallet.webp:
top-down studio photograph, dark pine-green pebbled leather card holder with gold
AVOCARD lettering, champagne and ivory cards, the original B sprout mascot as an
enamel charm on a gold chain, emerald silk folds, no overlay text. Wide campaign and
separate portrait framing with space below for live Korean text. The menu and FAQ
retain the original AvocadoMascot artwork.

CardGorilla's 2026 selection-benefit trend report supports offering convenience and lifestyle
choices, but does not establish that all users prefer the same card:
https://www.card-gorilla.com/contents/detail/4317

## Checks

- npm run validate:discovery
- npm run validate:verified
- npm run build
- npm start -- -p 3035
- npm run test:browser (after npx playwright install chromium)
