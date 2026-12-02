# study1v1

study1v1 is an AP Physics 1 head-to-head game. The Node server serves the website, hosts WebSocket matches, and stores player profiles and match history.

## Run locally

```sh
npm install
npm start
```

Open <http://localhost:3000>. Without `DATABASE_URL`, the server uses the local `accounts.json` store. If Neon variables are present in `.env.local`, the app uses Neon Postgres and Neon Auth instead.

Matches use five shared questions (three multiple-choice and two free-response): two Easy and three Hard. Former AP-level questions are now classified as Hard. If the score is tied after five questions, a sixth unique tiebreaker question is played; the first correct answer wins immediately, with no grace period. On other questions, the first correct answer gives the opponent a fresh 15-second grace period, then both advance together. A wrong answer locks that player out for the current question without advancing it; if both players are locked out, the game advances immediately. In competitive matches, leaving the game tab or pasting into an unanswered free-response field counts as a wrong answer and shows an opponent laugh reaction; practice rounds allow tab switching and pasting. Each question has a hard time limit of 60 seconds for Easy and 120 seconds for Hard. The most correct answers win, with completion time breaking ties. Players can laugh at their opponent, adding 0.5 seconds to their own finish time per laugh. The results screen lets players review each question, their answer, and the correct answer, with step-by-step solutions and diagram popups when available.

Each quiz also selects three subtopics from its subject and draws questions across
those focus areas. The selected topics are shown before the match starts.
Player profile, audio, and physics-notation settings are available at `/settings`.
Audio and notation preferences are saved in the current browser.

## Neon and Render

The Neon project is linked to the `production` branch. `neon.ts` enables Neon Auth; Postgres is available on every Neon branch. After `neon deploy`, configure these variables in the Render service's Environment settings, using the values from the local `.env.local` file without committing that file:

- `DATABASE_URL` — pooled Neon Postgres connection string
- `NEON_AUTH_BASE_URL` — Neon Auth base URL
- `NEON_AUTH_JWKS_URL` — Neon Auth JWKS URL
- `NEON_API_KEY` — server-only Neon API key used to delete Managed Auth users
- `NEON_PROJECT_ID` and `NEON_BRANCH_ID` — Neon project and production branch IDs for account deletion

Keep `.env.local` private. The app loads it automatically for local development. Render's start command is `npm start`; use Node.js 20.19 or later. Neon Auth's trusted origins must include the deployed website origin.
Keep `NEON_API_KEY` private and configure it only in the server environment, never in browser code.

Set `ADMIN_EMAILS` to a comma-separated list of registered account emails to grant leaderboard moderation access (for example, `ADMIN_EMAILS=admin1@example.com,admin2@example.com`). Locally, put it in `vector/.env.local`; on Render, add it under the service's **Environment** settings, then restart the service. Admins can ban ranked players from the leaderboard; bans persist until an admin unbans them, disconnect active sessions, and block gameplay connections. They can also add or remove Rubies from ranked players there.

## Player safety and privacy

Players can report or block profiles from the player directory and report or block a real opponent from the match results. Blocking prevents new matchmaking, private-match joins, ghost challenges, chat, and rematches between those accounts; a match already in progress is not forcibly ended. Admins can ban a reported player and review, resolve, or dismiss reports in the **Player reports** section of `/leaderboard`. Reports are limited to five per account per hour. Closed reports are removed after 180 days; deleting either account anonymizes its report references. Configure `ADMIN_EMAILS` as above to access the moderation queue.

The app also limits block changes (30 per account per minute), match chat (8 messages per account per 10 seconds), and WebSocket messages (60 per connection and 120 per account per 10 seconds); individual WebSocket messages are capped at 16 KB. These limits are held in process memory, so they apply per running server process and are not shared across multiple instances. If the service is scaled horizontally, move the counters to a shared store such as Upstash Redis.

`/privacy` describes the profile, gameplay, guest-cookie, report, and deletion data currently handled by the app. The privacy contact defaults to `matthew.lit12@gmail.com`; set `SUPPORT_EMAIL` in the Render service environment or local `.env.local` to override it.

Google sign-in uses the existing Neon Auth client. Google is available with Neon’s shared credentials for development; for production, configure an OAuth client that you own in Neon Auth. Register `{NEON_AUTH_BASE_URL}/callback/google` as the authorized redirect URI in Google, and add each app origin that is used as the sign-in `callbackURL` to Neon Auth’s trusted domains. Neon creates a user when no account matches the Google email. It only auto-links an existing account when its trusted-provider and email-verification checks pass; if linking is declined, sign in with the existing method and connect Google from `/settings`. Do not expose an unauthenticated email lookup or put the Google client secret in the repository or browser code. Each Neon branch has its own Auth URL and may need its own OAuth setup.

Players can start as guests without signing in. Guest progress and match history are linked to a random, HttpOnly browser cookie; guests can play casual matches and bots but cannot queue Ranked. Bot matches remain in match history and total game counts, but do not affect win/loss/draw records or Ranked ratings. Creating or signing into an account links the guest's casual stats and history to that account. Neon Auth accounts use email-based sign-in; legacy username/password sessions do not transfer, and signup does not ask for a legacy Vector password.

The lobby lets players browse registered profiles and challenge replayable performances to casual ghost matches. Open `/leaderboard` for the top 50 ranked players by rating; guests and players without a completed Ranked match are excluded. Public profiles also offer **Play their ghost** when a replayable match is available. Ghosts replay saved answers and response pace; older answers without timing data use an approximate delay.

Players can permanently delete their account or guest data from **Settings**. Account deletion removes the Neon Auth user, profile, and match history and anonymizes opponent references in other players' histories. See `/privacy` for the deletion flow and data-retention details.

## Optional legacy profile import

Import is manual and is never run by the app. It requires `DATABASE_URL`, and refuses to overwrite a Neon account store that already contains profiles:

```sh
npm run import:accounts -- --source /absolute/path/to/accounts.json
```

## Build & Tests

```sh
npm run build
```

This runs [`scripts/build.js`](scripts/build.js) to bundle the browser entrypoints (`public/app.bundle.js`, `public/profile.bundle.js`, `public/leaderboard.bundle.js`, `public/shop.bundle.js`, `public/settings.bundle.js`, and `public/replay.bundle.js`), compile [`public/styles/main.css`](public/styles/main.css) into `public/style.css`, and syntax-check `server.js` and `server/**/*.js`. Use `npm run build:js` or `npm run build:css` when changing only one side.

For faster test feedback, run targeted suites during iteration (`npm run test:unit`, `npm run test:templates`, `npm run test:diagrams`, `npm run test:api`) or `npm test` for the full suite.
