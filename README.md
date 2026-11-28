# PitchMate AI — Complete Project

A responsive student-entrepreneurship assistant with four AI tools, a saved-ideas dashboard, report export, and a Node/Express + Groq backend.

## Features

- **Analyze My Idea** — structured business idea review and practical verdict.
- **Shape Your Idea** — turns a rough thought into a clearer business concept.
- **Explore the Market** — customer, competitor-category, opportunity, and validation guidance. It is instructed not to invent market data.
- **Prepare Your Pitch** — student-friendly Shark Tank-style pitch and judge questions.
- **Dashboard** — total analyses and recently saved work.
- **Saved analyses** — stored in the current browser using localStorage (not a cloud account).
- **Export** — download an analysis as a Markdown report or print/save it as PDF through the browser.
- **Security** — API key stays on the server, Helmet security headers, Content Security Policy, JSON size limit, input validation, task allow-list, no public static access to server files, hashed IP quota keys, and app-level daily/minute limits.
- **Responsive layout** — works on desktop and mobile.

## Requirements

- Node.js 18 or newer
- A Groq API key

## Setup

1. Extract the ZIP into a new folder. Keep your older project folder as a backup.
2. Open the extracted folder in VS Code.
3. Open a terminal in that folder and run:

   ```bash
   npm install
   ```

4. Copy `.env.example` and name the copy `.env`.
5. Open `.env` and replace `PASTE_YOUR_GROQ_API_KEY_HERE` with your own Groq key. Do not share the key, upload `.env`, or paste it into frontend files.
6. Start the app:

   ```bash
   npm start
   ```

7. Open `http://localhost:3000`.

To stop the server, focus the terminal and press `Ctrl + C`.

## Test the quota module

```bash
npm test
```

## App-level limits

Defaults in `.env.example`:

- 20 requests per IP/network per India calendar day
- 900 requests across the whole app per day
- 25 requests across the whole app per minute

These are **PitchMate's own limits**, not Groq's limits. Groq may apply separate account/model rate limits.

The 20-request counter is network/IP-based, not a verified personal account limit. People sharing the same Wi-Fi/network may share the counter. A different network may have a different counter. Real per-person quotas require sign-in and a proper user database.

The app counts a request when it is accepted for processing, even if the AI provider later returns an error. This helps prevent repeated retries from bypassing the app limit.

## Saved work and privacy

Saved analyses use this browser's localStorage. They stay on that browser/device unless the browser's site data is cleared. They are not uploaded to a PitchMate account or synchronized between devices. Avoid saving private or sensitive personal information in business ideas.

## Important deployment notes

This starter is intended for local demos and supervised school presentations. Before public internet deployment, add HTTPS, a proper database, authentication, persistent rate limiting (for example Redis), monitoring, and a reviewed privacy notice. If hosting behind a reverse proxy, configure Express `trust proxy` only for the exact trusted proxy; do not enable it blindly.

The app's IP quota is stored in a local JSON file and is suitable for a small single-process demo, not a multi-server production deployment.

## Troubleshooting

- **AI not configured:** check that `.env` is in the project root, is named exactly `.env`, and contains `GROQ_API_KEY=...`. Restart the server after editing it.
- **401/403:** the API key may be invalid or inactive.
- **429:** either PitchMate's app quota or Groq's provider quota may have been reached.
- **Model error:** check whether the model in `GROQ_MODEL` is available to your Groq account.
- **Port already in use:** stop the earlier server terminal, or set another `PORT` in `.env`.

Never share your API key or `.env` contents in screenshots or chats.
