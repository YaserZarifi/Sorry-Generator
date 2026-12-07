# Sorry Generator

<!-- Screenshot or GIF goes here -->

Forgot to answer for three weeks? Pick a persona, add some dramatic timing, and return to the chat like nothing happened.

## What it does

- Creates warm, silly apologies as a noble knight, a disappointed grandma, or a shipwrecked pirate.
- Supports English, Persian, Dari, Russian, Spanish, German, Arabic, Portuguese, French, Chinese, Hindi, and Italian.
- Keeps all message text in your browser. There is no server, account, analytics, or API key.
- Copies or shares the result, with a clean card that is ready for a screenshot.
- Follows your device theme or lets you pick light and dark mode.

## Run it

```sh
npm install
npm run dev
npm test
npm run build
```

## Add a language

Add a language entry to `languageInfo` in `src/languages.ts`, then add `src/i18n/<code>.json` and `src/content/<code>.json`. The page routes, language picker, metadata, and sitemap are generated from that config list.

UI labels and SEO descriptions belong in the i18n file. Apology phrases belong in the content file. For Persian, Dari, Arabic, or another right-to-left language, set `direction` to `rtl`. Please ask a native speaker to review new translations before release.

## Add an apology style

Add its identifier to the `styles` list in `src/config.ts`, give it a translated name in every i18n file, and add its emoji, accent color, openings, excuses, dramatic lines, and closings to every content file. The generator assembles the pools, so each new style gets a large set of combinations without a backend.

## Contributing

Small improvements and careful translations are welcome. Keep the app static, keep message text on-device, and run the tests and production build before opening a change. No solemnity required.
