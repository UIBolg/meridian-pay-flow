# Wared design rules

- **Color:** navy is primary: the panel with the key figure, the open tab, bank cards and text. Indigo is secondary: main buttons, links and progress. Green is money in, red is money out or a warning. No other colors, no gradients, no see-through layers, except the tab bar.
- **Type:** Manrope for English, Readex Pro for Arabic. 12, 14, 16, 20, 24 and 36px, with 60px for the amount being typed. Weights 400, 600 and 700. Money uses equal-width digits.
- **Space:** 16px page edge, 20px between blocks, 20px inside cards.
- **Icons:** only `src/components/icons.tsx`. 24px grid, 1.75 stroke, round ends.
- **Parts:** build screens from `src/components/kit.tsx` before writing new markup.
- **Motion:** feedback on tap only (`press`), plus one check mark when money is sent. Reduced-motion settings are respected.
- **Touch and contrast:** tap areas are at least 44px (chart bars: 24px wide). Text meets WCAG AA.
- **Language:** every text goes through `t()` and has an Arabic line in `src/lib/arabic.ts`. Use start and end, never left and right. Money, digits and keypads stay left to right.
