# study1v1

study1v1 is an AP Physics 1 head-to-head game. The Node server serves the website, hosts WebSocket matches, and stores player profiles and match history.

## Run locally

```sh
npm install
npm start
```

Open <http://localhost:3000>. Without `DATABASE_URL`, the server uses the local `accounts.json` store. If Neon variables are present in `.env.local`, the app uses Neon Postgres and Neon Auth instead.

Matches use five shared questions (three multiple-choice and two free-response). A wrong answer locks that player out for the current question without advancing it; if both players are locked out, the game advances immediately. Leaving the game tab or pasting into a free-response answer field during an unanswered question counts as a wrong answer, and the opponent's laugh reaction is shown. The first correct answer gives the other player a 12-second grace period, then both advance together. Each question also has a hard time limit of 45 seconds for Easy, 120 seconds for Hard, and 180 seconds for AP exam questions. When a match selects from multiple difficulty tiers, it favors the less difficult tier. The most correct answers win, with completion time breaking ties. Players can laugh at their opponent, adding 0.5 seconds to their own finish time per laugh. The results screen lets players review each question, their answer, and the correct answer.

## Neon and Render

The Neon project is linked to the `production` branch. `neon.ts` enables Neon Auth; Postgres is available on every Neon branch. After `neon deploy`, configure these variables in the Render service's Environment settings, using the values from the local `.env.local` file without committing that file:

- `DATABASE_URL` — pooled Neon Postgres connection string
- `NEON_AUTH_BASE_URL` — Neon Auth base URL
- `NEON_AUTH_JWKS_URL` — Neon Auth JWKS URL

Keep `.env.local` private. The app loads it automatically for local development. Render's start command is `npm start`; use Node.js 20.19 or later. Neon Auth's trusted origins must include the deployed website origin.

The site can be viewed without signing in. Users must create an email-based Neon Auth account to play or manage a profile. Existing username/password sessions do not transfer to Neon Auth; users must create a Neon Auth login. If legacy profile data is imported, matching profiles are transferred only after the user proves ownership with their original Vector password. Users can choose a different player username if their first choice is unavailable.

Players can permanently delete their account from the account menu. This removes their profile and match history and anonymizes their opponent references in other players' histories.

## Optional legacy profile import

Import is manual and is never run by the app. It requires `DATABASE_URL`, and refuses to overwrite a Neon account store that already contains profiles:

```sh
npm run import:accounts -- --source /absolute/path/to/accounts.json
```

## Build

```sh
npm run build
```

This bundles the browser-side Neon Auth client into the ignored `public/app.bundle.js` file and syntax-checks the server.
