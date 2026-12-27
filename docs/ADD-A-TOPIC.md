# How to add a new topic

A topic is one small file. You describe how to make a question and which mistakes children typically make; the app then gives you on-screen solving, multiple choice, printing, the answer key, camera checking, reports and adaptive tests for free. Expect to touch five files, with about 20 lines of new code.

Türkçesi: [YENI-KONU.md](YENI-KONU.md)

## 1. Write the topic

Create `js/topics/minutes.js`:

```js
/* Hours and minutes to minutes */
(function (def) {
  if (typeof module === 'object' && module.exports) module.exports = def; else def(self.Engine);
})(function (E) {
  'use strict';
  E.registerTopic({
    id: 'min',
    name: { tr: 'Dakikaya çevirme', en: 'Hours to minutes' },
    grades: [3, 4],
    kind: 'int',
    // r: random numbers, grade: 1-4, level: 1-3
    generate(r, grade, level) {
      const h = r.int(1, level + 1), m = 5 * r.int(1, 11);
      return {
        answer: h * 60 + m,
        key: `${h}:${m}`,
        h, m,
        text: { tr: `${h} saat ${m} dakika kaç dakikadır?`, en: `How many minutes are there in ${h} h ${m} min?` }
      };
    },
    // [wrong answer, reason], most typical first
    mistakes({ h, m }) {
      return [[h * 100 + m, 'hour_is_100'], [h + m, 'hour_not_converted'], [h * 60, 'minutes_missed']];
    }
  });
});
```

Three rules:

- **Only use `r` for randomness** (`r.int(low, high)`, `r.pick(list)`, `r.shuffle(list)`, `r.until(make, test)`), never `Math.random()`. The code printed on a sheet stores just the settings and a seed, so the same seed must always give the same questions.
- **`key` identifies a question.** Two questions with the same key count as a repeat and are avoided on one sheet.
- **Every wrong answer must come from a real mistake.** That is what makes the options and the diagnosis useful. If you give fewer than three, close numbers fill the gap.

## 2. Load it, always at the end

- `index.html`: add `<script src="js/topics/minutes.js"></script>` after the last topic
- `js/topics/index.js`: add `'minutes'` to the end of the list

The order is part of the sheet code. A topic added in the middle would break every sheet that is already printed.

## 3. Explain the mistakes

Add one line per reason to `js/i18n.js`, as `key | Turkish | English`:

```text
why_hour_is_100|Bir saati 100 dakika saymış.|Counted one hour as 100 minutes.
why_hour_not_converted|Saati dakikaya çevirmeden toplamış.|Added the hours without turning them into minutes.
why_minutes_missed|Kalan dakikaları eklememiş.|Forgot to add the extra minutes.
```

You do not speak Turkish? Write the English text in both columns and say so in the pull request.

## 4. Test it

In `tests/engine.test.mjs`, append `min_1` (the topic id plus `_1`) to the skill order list and add a check that works out the answer **independently**, without calling your own code. Then run:

```sh
npm install
npm test
npm run stamp
npm start
```

Open the address that is printed, pick your topic, solve a few questions and look at the print preview on both sheet types.

## Kinds of answers

| `kind` | Stored value | Example |
| --- | --- | --- |
| `int` | whole number | `42` |
| `clock` | minutes on a 12-hour dial, 0–719 | 3:45 → `225` |
| `frac` | text | `'3/4'` |
| `dec`, `money` | hundredths | 1.25 → `125` |
| `text` | typed text | `'ka-lem'` |
| `choice` | text that is picked from options | `'cold'` |

If equal answers can be written in different ways, add `check(question, value)` and return `true` for the ones to accept. To draw something, return `figure: { svg: '<svg …>' }`; never put text typed by a user into it.

A topic with several skills uses `E.register({ id, name, skills })` instead; `js/topics/geometry.js` is a short example.
