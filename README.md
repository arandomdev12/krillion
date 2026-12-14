# Krillion — Daily Dive

A lightweight static daily trivia game inspired by rarity-ranked answer games. It runs in the browser, saves the current puzzle locally, and has no build step or backend.

## Run locally

Open `index.html` in a browser, or serve this folder with any static file server.

## Deploy on GitHub Pages

Push this folder's contents to the `main` branch of a GitHub repository. In **Settings → Pages**, set the source to **GitHub Actions**. The static files are ready to publish without a build step.

The game stores progress in the browser's local storage. The sample puzzle and answer list live in `game.js` and can be edited there.