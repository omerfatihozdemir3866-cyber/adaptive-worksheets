# Contributing

Thank you for helping! You do not need to know the whole project; most changes touch one or two files. There is no build step and no framework: edit a file and reload the page.

```sh
npm install      # only needed for the tests
npm start        # http://localhost:8080
npm test         # question engine, a few seconds
npm run test:all # everything, in a real browser (needs Chrome; set CHROME to its path if it is not found)
npm run stamp    # after changing any shipped file: refreshes the offline file list
```

## Good places to start

- **Add a topic**: [docs/ADD-A-TOPIC.md](docs/ADD-A-TOPIC.md) is a complete example in about 20 lines.
- **Add a language**: append its code to `LANGS` in `js/i18n.js` and add a column to the end of every line. Names of topics are in `js/topics/`. Word problems are written as separate sentences per language in `js/topics/stories.js`; please write natural sentences instead of translating word for word.
- **Report how scanning works for you**: phone model, browser, printer, light. Real-world reports are the most useful thing right now.

## Ground rules

- No server, no tracking, no accounts. Data stays on the device unless the user chooses their own Google Drive.
- Every wrong answer that is offered needs a reason a teacher would recognise.
- If you change how an existing topic makes questions, increase `CODE_VERSION`; sheets that are already printed must never be graded with the wrong key.
- The interface must work with a keyboard, a screen reader and at 360 px width.
- Use everyday words in the interface; children and parents read it.
