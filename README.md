# Wared

A concept business banking app for Android and iPhone. All data is sample data.

- **Android:** [download the app](https://github.com/UIBolg/meridian-pay-flow/releases/latest/download/Wared.apk) and open the file to install it.
- **iPhone:** open https://uibolg.github.io/meridian-pay-flow/ in Safari, tap Share, then Add to Home Screen. The Xcode project for an App Store build is in `ios/`.

`bun run build:app` rebuilds the screens and copies them into `android/` and `ios/`. Every push to `main` builds a new Android file.

## What it does

- **Home:** balance, unpaid invoices, spending for the last 7 days and recent payments.
- **Transfer:** send money to a saved person or a new one. Every transfer asks for the PIN.
- **Invoices:** create an invoice, share it with the client, and match the CliQ payment to it.
- **Payments:** every payment in one list, with receipts and a download.
- **Cards and Analytics:** card limits, and what was spent and earned.
- English and Arabic.

This is a demo. CliQ and JoFotara are not connected, and no real money moves.

## Development

You need [Bun](https://bun.sh).

```sh
bun install
bun run dev
```
