# Goal planner

Next.js (JavaScript), Tailwind CSS, MongoDB Atlas, Google sign-in.

## Run it
You need Node 20.9 or newer.

1. `npm install`
2. `cp .env.example .env.local`, then fill in the four values (below).
3. `npm run dev` and open http://localhost:3000

### MongoDB Atlas
1. Create a free cluster at https://www.mongodb.com/atlas
2. Database Access: add a user with a password.
3. Network Access: add your current IP address.
4. Connect > Drivers: copy the string into `MONGODB_URI`, with your password and `/goal-planner` before the `?`.

### Google sign-in
1. In https://console.cloud.google.com create a project and configure the OAuth consent screen (add yourself as a test user).
2. Credentials > Create credentials > OAuth client ID > Web application.
3. Authorised redirect URI: `http://localhost:3000/api/auth/callback/google` (add your live domain's version when you deploy).
4. Copy the client ID and secret into `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
5. Run `npx auth secret` for `AUTH_SECRET`.

## First use
1. **Goals**: add your end goal, deadline and steps.
2. **Week**: add a weekly goal under a step, then daily actions with days, time and a minimum version.
3. **Rules**: add if-then rules such as "running late, move to 21:30".
4. **Today**: check in, and tap an event when the day changes.

## How streaks work
- A day counts when every must-do action is done, at least the minimum version.
- Rest days and sick or travel days pause the streak.
- Every 7 counted days earns a freeze (2 at most), which covers one missed day.
- Past check-ins can be edited for 7 days.

## Code map
- `lib/` - dates, streaks, rules, reports (pure, tested with `npm test`), models and queries
- `app/actions.js` - every write, scoped to the signed-in user
- `components/views/` - screens
