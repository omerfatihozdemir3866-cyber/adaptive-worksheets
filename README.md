# Worksheet Maker

**Primary school worksheets that learn from the child's mistakes.** Print a sheet, let the child fill it in with a pencil, scan it with a phone, and print the next sheet from what went wrong. Free, open source, no sign-up, and it all runs in your browser.

### [Open the app](https://omerfatihozdemir3866-cyber.github.io/adaptive-worksheets/) · [Try the scanner with a sample form](https://omerfatihozdemir3866-cyber.github.io/adaptive-worksheets/#check) · [Türkçe](README.tr.md)

![Pick topics, print, fill in with a pencil, scan with the camera, see the reason for each mistake, print a new sheet](docs/demo.gif)

<sub>The paper in this animation is computer-generated; the app itself is really reading it.</sub>

## Why it is different

- **Wrong answers mean something.** The options for 49 + 39 include 718, because that is what a child gets who writes both sums side by side. The report says so in plain words.
- **70 / 30.** A new test takes 70% of its questions from topics with mistakes and 30% from topics the child knows.
- **The paper checks itself.** A small QR code holds the settings of the sheet, so any phone can regenerate the questions and grade it. Images never leave the device.

## What is inside

| | |
| --- | --- |
| **40 skills, grades 1–4** | addition and subtraction with regrouping, times tables, division, telling time, fractions, decimals, money (₺ $ € £), perimeter and area, word problems, patterns, balance puzzles, find the mistake, Turkish and English vocabulary |
| **On screen** | keyboard-friendly solving, setting a clock, shading fractions, reading aloud, answering by voice, scratchpad with base-ten blocks and an abacus, step-by-step visual solutions |
| **On paper** | A4 and US Letter, classic or multiple choice, answer key, weekly puzzle, listening QR codes, and a drag-and-drop studio for your own layout |
| **For teachers** | paste a class list, print a named sheet for everyone, scan the pile one after another, class report, CSV and optional Google Sheets export, live class over local Wi-Fi without a server |
| **For motivation** | daily streak, badges, race against your own record, report card and certificate |
| **For everyone** | English, with Turkish one tap away, easy-read letter spacing, high contrast, screen reader support, works offline as an installed app |

![A class report with the topics that need work](docs/class.png)
![The design studio](docs/studio.png)

## Run it yourself

Download the project and open `index.html`. That is all; there is nothing to install or build. For the camera, installing as an app and sharing links, serve it over HTTPS (GitHub Pages works well) or run `npm start`.

Google Drive backup and Sheets export need a client ID that belongs to the site's address. On your own copy, add your own free one or leave it empty to hide the buttons: [docs/GOOGLE-SETUP.md](docs/GOOGLE-SETUP.md).

## Use the question engine in Node

```js
const Engine = require('./js/topics');
const sheet = { type: 'mc', grade: 2, diff: 1, cur: 'USD', seed: 42, total: 10, skills: ['add_c', 'clk_qt'] };
const questions = Engine.generate(sheet);      // always the same for the same seed
const code = Engine.encode(sheet);             // the short code printed on the sheet
const result = Engine.grade(questions, questions.map((q) => q.correct));
```

## How well tested is it?

The engine is checked with over a million generated questions and assertions, with answers recomputed independently. The interface is tested in a real browser. The scanner is tested with 44 computer-made photos (tilted, upside down, dim, blurred, in shadow) and simulated camera feeds.

**Not tested yet:** a wide range of real printers, pencils and phones, real microphones, and live class on school networks. If something does not scan, [please tell us](https://github.com/omerfatihozdemir3866-cyber/adaptive-worksheets/issues/new/choose).

Word problems combine 51 hand-written sentence patterns with lists of things and places; together that makes 33,945 distinct templates per language, each with fresh numbers.

## Contribute

Adding a topic takes about 20 lines: [docs/ADD-A-TOPIC.md](docs/ADD-A-TOPIC.md). See also [CONTRIBUTING.md](CONTRIBUTING.md) and the [ROADMAP](ROADMAP.md).

## Privacy and license

No accounts, no ads, no tracking: [privacy](privacy.html). Released under the [MIT license](LICENSE); third-party parts are listed in [THIRD-PARTY.md](THIRD-PARTY.md). Built with the help of an AI coding assistant (Claude).
