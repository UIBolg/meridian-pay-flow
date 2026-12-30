# Wared

A concept business banking app for Android and iPhone. All data is sample data.

- **Android:** [download the app](https://github.com/UIBolg/meridian-pay-flow/releases/latest/download/Wared.apk) and open the file to install it.
- **iPhone:** open https://uibolg.github.io/meridian-pay-flow/ in Safari, tap Share, then Add to Home Screen. The Xcode project for an App Store build is in `ios/`.

`bun run build:app` rebuilds the screens and copies them into `android/` and `ios/`. Every push to `main` builds a new Android file.

## What it does

- **Home:** balance, unpaid invoices, spending for the last 7 days and recent payments.
- **Transfer:** send money to a saved contact or a new one. Every transfer is confirmed with Face ID or a fingerprint, with a PIN as backup. In a browser this check is only a sample; the installed app asks the phone.
- **Account details:** the CliQ name and IBAN, to copy or share.
- **Invoices:** write a draft, send it to the client as a PDF, and match CliQ payments to it, in full or in part.
- **Payments:** every payment by month, with receipts and a download.
- **Cards and Analytics:** each card's number, limit and activity, and what was spent and earned.
- **Login:** a password the first time, then Face ID, a fingerprint or a PIN.
- English and Arabic.

This is a demo. CliQ and JoFotara are not connected, and no real money moves.

## Development

You need [Bun](https://bun.sh).

```sh
bun install
bun run dev
bun run test   # the money logic
```
