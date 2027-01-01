# Monthly Wrap Up

A Windows desktop app for making a monthly book reading wrap up graphic.

- Month and year header
- Portrait or landscape canvas
- Upload a PNG background
- Choose how many books (1–20) and upload a cover PNG for each
- Drag books to move them, drag the corner dot to resize; the 1–5 star rating stays grouped with its cover (click a star to set it, click the same star again to clear)
- Export the finished graphic as a PNG

## Run locally
    npm install
    npm start

## Build the Windows installer
    npm run dist

The installer is written to `dist/`. The GitHub Actions workflow `Build Windows installer` also builds it on every push and pull request; download it from the run's **Artifacts**. The installer is unsigned, so Windows SmartScreen may show an "unknown publisher" warning the first time.
