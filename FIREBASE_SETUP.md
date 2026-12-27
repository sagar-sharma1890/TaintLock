# Firebase Auth setup

The site uses Firebase Authentication for email/password accounts, email verification, password recovery, and persisted browser sessions.

## 1. Configure a Firebase project

In Firebase Console, select or create a project and register a Web App under Project settings → Your apps. In Authentication, enable the Email/Password sign-in provider.

## 2. Add the Web App configuration

Copy the `apiKey`, `authDomain`, `projectId`, and `appId` values from the Web App configuration into `firebase-config.js`. These are browser configuration values. Never put a Firebase service-account JSON file, private key, or Admin SDK credential in this static site.

## 3. Authorize local and deployed domains

In Authentication → Settings → Authorized domains, add `localhost` for local development. Enter the hostname only, with no protocol or port. Add the deployed hostname when the site is published.

The app sends verification and password-reset emails with a continue URL back to `signin.html`. Firebase's default email action handler processes the link and returns the user to the site.

## 4. Run locally

From this folder, run `python -m http.server 8000` and open `http://localhost:8000/signin.html`.

Firebase authentication is enabled in `firebase-auth.js` with `AUTH_REQUIRED = true`. Sign-in, account creation, password recovery, and the download-page guard use Firebase Authentication. For local preview without sign-in, set the flag to `false` temporarily.

## Authorization boundary

The repository is a static HTML site. The download page checks Firebase Auth in browser code, but a static host still serves HTML and assets directly. Do not use this gate to protect private files or privileged server operations. Enforce access with a trusted backend and Firebase Security Rules for any Firebase data.

The `xyz@gmail.com` exception is only a convenience for the shared prototype demo login. It does not grant an admin role, verify ownership of that email, or protect private resources. Because that address cannot receive email, password recovery is unavailable for it. Anyone who creates the account first could set its password, so create it once and share the password only with the demo team.
