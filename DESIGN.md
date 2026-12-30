# Wared design rules

- **Color:** indigo is the brand and every main action. Navy holds the one key figure on a screen. Green is money in, red is money out or a warning. No other colors, no gradients, no see-through layers, except the tab bar and the shade behind a `PopUp`.
- **Type:** Manrope for English, Readex Pro for Arabic. 12, 14, 16, 20, 24 and 36px, with 60px for the amount being typed. Weights 400, 600 and 700. Money uses equal-width digits.
- **Space:** 16px page edge, 20px between blocks, 12px between cards that belong together, 20px inside cards.
- **Icons:** only `src/components/icons.tsx`. 24px grid, 1.75 stroke, round ends.
- **Transfer:** the last person paid is the big card, with "Send again". The other contacts are one list with the bank and account. A tap on a contact opens a sheet (`PopUp`) with "Send money" and "Edit". The amount screen only asks for the amount. The review looks like an invoice or a payment: the amount on navy, then the details on a white card. Sending is confirmed with Face ID or a fingerprint (`OwnerCheck`); the PIN is only the backup. The PIN screen repeats who gets how much above four boxes. Success screens use `SuccessPanel`, then the details, then the buttons.
- **Moving money:** a transfer waits on its own screen, then says "Transfer sent" or "Money not sent". It is never "sent" without an answer. Money that takes days says "On the way" in Payments.
- **Numbers:** every total and chart is added up from the list of payments (`src/lib/account.ts`). Never type a total by hand.
- **Going back:** "back" in the browser or on Android goes one step back, never out of a half-finished transfer (`useBackButton`).
- **Buttons at the bottom:** on every step, form and detail screen the main button sits at the bottom, in a `BottomBar` that stays in view while the rest scrolls. Notes and smaller actions go above it. On the five tab screens the tab bar has that place, so their button stays with the content it belongs to.
- **Forms:** fields and form buttons (`btn-form`) are 56px high with a 20px radius (`rounded-xl`), and the label is centered. The second button on a screen is the same size, white with a border (`btn-quiet`). The arrow in a circle (`btn-main`) is only for "Send money" on Home, nowhere else. Small 44px buttons and choices are pills.
- **Parts:** build screens from `src/components/kit.tsx` before writing new markup.
- **Motion:** feedback on tap only (`press`), plus a check mark when something is done, a spinner while waiting and the splash screen, which shrinks into the logo on the login screen. Reduced-motion settings are respected.
- **Touch and contrast:** tap areas are at least 44px (chart bars: 24px wide). Text meets WCAG AA.
- **Language:** every text goes through `t()` and has an Arabic line in `src/lib/arabic.ts`. Use start and end, never left and right. Money, digits and keypads stay left to right.
- **Words:** short and plain, one word for each thing: "contact" for anyone who sends or gets money, "Not paid" (never "Unpaid"), "two-step login", "Go to Home". Say what happens, not how it works. An error says what is wrong and what to do. Demo limits are always stated.
