# TaintLock

**Your AI agent. Your data. Your control.**

TaintLock is a hackathon prototype exploring privacy controls for browser agents. Its current Chrome extension checks supported form submissions on sites the user enables, then lets the user review a detected risk before the form continues.

## Screenshots

The screenshots below use synthetic example data.

### Website

![TaintLock website landing page](screenshots/website-home.png)

### Chrome extension popup

![TaintLock extension popup with per-site protection and a local activity summary](screenshots/extension-popup.png)

### Form protection review

![TaintLock review dialog showing detected categories and block, mask, and allow choices](screenshots/protection-review.png)

## What works in this MVP

- Chrome Manifest V3 extension with **per-site access**. Protection runs only on a site the user enables.
- Form-submit checks for email, phone, and API-key patterns.
- A review dialog with block, mask, and allow actions when supported patterns are found.
- Local activity summaries that store signal categories, source and destination hostnames, risk, and the chosen action. Raw form values are not sent to a TaintLock backend or written to the activity list.
- Static website pages for the product overview, sign-in, setup instructions, and a synthetic form demo.
- Light and dark themes with animated theme switching.

## Project status and limits

The extension currently covers supported form submissions on enabled sites. It does not inspect custom JavaScript network requests or every action performed inside an AI agent. The backend security service and a full activity dashboard have not been built or connected yet. The website and extension are a demonstrable first slice of the larger project.

## Run the website locally

From the project folder, start a static server:

```bash
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000).

## Load the Chrome extension

1. In Chrome, open `chrome://extensions/` and switch on **Developer mode**.
2. Choose **Load unpacked** and select this repository's `extension` folder.
3. Open an HTTP or HTTPS website and choose the TaintLock toolbar icon.
4. Select **Enable protection on this site** and grant Chrome access for that site.
5. Submit a supported form with synthetic data to review the block, mask, and allow choices.

For a guided local example, open `http://localhost:8000/extension-demo.html`. The page uses synthetic sample data and does not send the form values. The extension's activity log is stored in `chrome.storage.local` in the current Chrome profile.

## Repository layout

```text
.
├── index.html                 Product landing page
├── signin.html                Firebase email/password sign-in
├── download.html              Extension setup page
├── extension-demo.html        Local synthetic form demo
├── extension/                 Chrome Manifest V3 extension
├── screenshots/               README screenshots
├── assets/                     GitHub social preview artwork
├── firebase-auth.js           Sign-in and session handling
├── firebase-config.js         Public Firebase web app configuration
├── FIREBASE_SETUP.md          Firebase setup notes
├── style.css                  Website styles
├── theme.js                   Theme selection and transition
└── motion.js                  Scroll reveal behavior
```

## Authentication

Firebase email/password authentication is enabled for the sign-in and setup pages. Review [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for the configuration and authorized-domain notes. The download-page session check is client-side and is suitable for this prototype; it is not server-side authorization for private files or privileged operations.

## Team

Built by Team Null Coders for a hackathon project.
