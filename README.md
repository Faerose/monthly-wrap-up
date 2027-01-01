# Monthly Wrap Up

A Windows desktop app for making a monthly book reading wrap up graphic.

- Month and year header
- Portrait or landscape canvas
- Upload a PNG background
- Choose how many books (1–20) and upload a cover PNG for each
- Drag books to move them, drag the corner dot to resize; the 1–5 star rating stays grouped with its cover (click a star to set it to 25%; click the same star again for 50%, 75%, then a full star; one more click clears it. Clicking a different star fills earlier stars fully and starts that star at 25%)
- Export the finished graphic as a PNG

## Run locally
    npm install
    npm start

## Build the Windows installer
    npm run dist

The installer is written to `dist/`. The GitHub Actions workflow `Build Windows installer` also builds it on every push and pull request; download it from the run's **Artifacts**. The installer is unsigned, so Windows SmartScreen may show an "unknown publisher" warning the first time.

## Automatic updates
Every push to `main` builds the installer, sets the version to `1.0.<run number>`, and publishes a GitHub Release containing the installer and `latest.yml`. The installed app checks the latest release on launch, downloads any newer version in the background, and offers to restart to install it (otherwise it installs when the app is closed). This works because the repo is public; a private repo would need a token baked into the app. Updates don't apply when running with `npm start`.
