# TaintLock 🔐

### Your AI Agent. Your Data. Your Control.

TaintLock is an AI-powered privacy firewall for browser agents, designed to detect sensitive data, track where it goes, and help prevent unauthorized sharing.

As AI agents interact with websites and perform tasks on behalf of users, sensitive information can be exposed without the user's knowledge. TaintLock aims to provide a security layer that monitors these interactions and helps users stay in control of their data.

## 🚨 The Problem

AI browser agents can interact with websites, access user information, and perform actions automatically. However, users may not always know:

- What sensitive information an agent accesses.
- Where that information is being sent.
- Whether a website or instruction is attempting to expose private data.
- When an action should be blocked or require user approval.

## 💡 Our Solution

TaintLock acts as a privacy and security layer between AI browser agents and websites.

It aims to detect sensitive information, track its movement, evaluate potential risks, and prevent unauthorized data exposure.

## ✨ Core Features (MVP)

- **Sensitive Data Detection:** Identify emails, phone numbers, and API-key patterns.
- **Data Flow Tracking:** Track the source, agent action, and intended destination of sensitive data.
- **Risk Assessment:** Classify potentially unsafe actions as Low, Medium, High, or Critical.
- **Protection Controls:** Mask sensitive values, request user approval, or block risky transfers.
- **Privacy Notifications:** Inform users about detected, blocked, shared, or unverified data activity.
- **Security Dashboard:** Display monitored events and generate session-level privacy reports.

## ⚙️ Planned Technology Stack

| Component | Technology |
|---|---|
| Browser Extension | TypeScript, Chrome Manifest V3 |
| Backend | Python, FastAPI |
| Frontend Dashboard | React |
| Detection | Regex, optional Microsoft Presidio |
| Database | SQLite |

## 🏗️ Project Architecture

TaintLock is planned around three main components:

1. **Browser Extension:** Monitors supported browser-agent interactions.
2. **Backend Security Engine:** Detects sensitive data and evaluates risk.
3. **Dashboard:** Displays security events, decisions, and privacy reports.

## 🚀 Project Status

**Currently in development.**

We are focusing on building a functional MVP that demonstrates sensitive-data detection, risk evaluation, and protection against unauthorized data transfers in a controlled browser-agent workflow.

## 🔒 Privacy & Security

TaintLock is designed with a local-first approach wherever practical. The project aims to minimize sensitive-data storage and avoid exposing actual private values in logs.

Protection is limited to supported and monitored workflows; it does not claim to inspect every internal AI operation or network request.

## 👥 Team

Built by a team of students passionate about AI, software development, and cybersecurity.

## 🎯 Vision

To make AI-powered browser automation safer, more transparent, and user-controlled.

---

**TaintLock — Don't just detect data leaks. Stop unauthorized sharing.**

## Static website prototype

This repository also includes the TaintLock website prototype:

- `index.html`: landing page
- `signin.html`: Firebase email/password sign-in, account creation, email verification for regular accounts, and password recovery. The shared prototype demo address `xyz@gmail.com` skips verification; see `FIREBASE_SETUP.md` for its limits.
- `download.html`: prototype extension page with a client-side session check

### Run locally

From the project folder, run `python -m http.server 8000` and open `http://localhost:8000`.

### Firebase Auth

See [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for project configuration and authorized domains. `firebase-config.js` contains the public Firebase Web App configuration; never place a service-account key in this static site. The download page's client-side session check is for the prototype and does not protect private files or privileged server operations.
