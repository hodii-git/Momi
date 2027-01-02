# Momi Build Plan

The single source of truth for what Momi is becoming, for developers and AI agents. Version 2, 29 December 2026, written against `main` at `ffbf590`. It replaces `docs/MOMI_BUILD_PLAN.md`.

## 0. How to work from this file

1. Read sections 0 to 5, then **only your task's row** and the files it names.
2. **One task per session.** Take the lowest-numbered `[ ]` task whose "Needs" are all `[x]`. If it turns out too big, split it into new rows and do the first.
3. Status: `[ ]` not started · `[~]` in progress (say where you stopped) · `[x]` done and tested · `[!]` blocked (say why) · `[-]` dropped (say why).
4. In the same commit as the code: update the status and add one line to the change log (section 10) with the task ID, files, how it was tested and what is left.
5. Do not tick anything you have not run. Say "untested".
6. Items in section 9 belong to the owner. Do not decide them.
7. Push to `main` when the task is done and checked, unless the owner says not to. Each push builds an APK. (Changed 29 December 2026; before, push only when asked.)
8. Never print or read in full `momi.html` or `friends/*.js`: they hold images as very long lines and will use up your context. Search them instead. `momi.html` and `friends/` exist twice (`public/` and `modules/momi-usage/android/src/main/assets/`); keep the copies identical.
9. Checks before finishing: `npx tsc --noEmit`; screens with `npx expo export --platform web` (the web build uses sample usage data); native changes need the APK build.

## 1. The product

- **Two kinds of account.** A **user** tracks their own screen time and pays. A **referee** only watches someone and never pays.
- **A user picks:** *On my own*, *Together* (compete and support each other) or *With a referee*. Together and With a referee **cannot be passed without sharing an invite link**.
- **Community tab:** friends, leaderboards (friends, region, country, worldwide), daily, weekly and annual challenges, stars and badges, chat, and the **Wall of Shame**.
- **Wall of Shame is give-and-get.** You see other people only if you opt in to share your own stats. You can opt out at any time. What it shows is what a referee would get.
- **Price:** monthly or annual subscription. Today's screen shows $4.99 a month, $29.99 a year, 7 days free.

**Removed on 29 December 2026. Do not build:** Bet against your discipline, Smart Help (watching how you scroll, AI analysis, its check-in prompts and the overlay replacements) and Guardian/kid. The current stop screen stays as it is.

## 2. What exists today

| Area | State at `ffbf590` |
|---|---|
| Stack | Expo 58, React Native 0.88, TypeScript; Android module `modules/momi-usage` (Kotlin); no tests |
| Sign-up order | Welcome → 10 questions → projection → mode → limits → your year → referee email (skipped for On my own) → permissions → paywall |
| Accounts | None. "Log in" only reopens what is on the phone |
| Data | On the phone, `AsyncStorage` key `momi.v2`. Daily history in `state.log` (`src/history.ts`) |
| Server | None. MongoDB chosen, not started |
| Referee | Just an email; invites open the mail app. Email required only for With a referee |
| Referee screen | `PersonProgress` in `Progress.tsx` takes a `Subject`; shows this phone's own data |
| Community | Designed screens with placeholders; ranks you against your goal and old habit |
| Payments | Not connected. 7-day trial counted on the phone, then a lock screen that cannot sell |
| Notifications | Local only |
| Avatars | Momi and 11 animated friends (`src/components/avatars.ts`) |
| iPhone | No native module; limits do not work |

**Files.** `App.tsx` router (screens are numbers, see `ScreenId` in `src/types.ts`) · `src/context/MomiContext.tsx` state, navigation, Back · `src/screens/` Flow (questions, projection, plan, paywall), Screens (welcome, mode, limits, referee, home), Permissions, Progress, Community, Settings, Notifications · `src/notices.ts`, `src/push.ts`, `src/usage.ts`, `src/store.ts`.

## 3. Sign-up flows

**User:** Welcome → **role** → existing questions → projection → mode → limits → your year → **invite** (share a link; required for Together and With a referee, skipped for On my own) → permissions → paywall with trial.

**Referee:** Welcome → **role** → name → accept the invite link → allow notifications → referee home. No usage permissions, no paywall.

A referee can later track their own time and keeps a referee view, one tap apart, no logging out. A user can add, change or remove referees and change mode in Settings.

## 4. Strategy

1. **Backend first.** Nothing social works until data leaves the phone.
2. **Order:** accounts and sync (1) → referees and push (2) → subscription (3) → community (4) → feedback and chat (5) → release and iPhone (6). The Apple entitlement request (P6-05) should be sent early.
3. **Serverless** (owner, 29 December): no server to run. The API is functions on Netlify. They share no memory and do not stay running, so anything kept between requests goes in MongoDB, and timed jobs (the `jobs/` tasks) are Netlify scheduled functions.
4. **The app never talks to MongoDB directly** and never holds database credentials. It calls the API over HTTPS. Secrets live in Netlify's environment variables, never in Git.
5. **Offline first.** Limits keep working with no network; the phone uploads later.
6. **The API decides** who may see what, scores, awards and subscription state. Never trust the app for these.
7. **Each phase ends usable.** Do not start a phase's screens before its routes work.

## 5. Rules for shared data

- Days are kept on the server for good, sessions included. Say so in plain words (P1-28), and delete everything with the account.
- Sign-up says plainly that stats are saved on our server. Never tell users their data stays on the phone once sync ships.
- Public screens show display name and avatar, not email or real name.
- Opt-ins are off by default and reversible. Account deletion removes the person from every collection and board.
- Report and block before any public content. No slurs anywhere. Strong language only as in D-6.
- A phone that is off looks like a deleted app: say "stopped reporting".

## 6. Data model (MongoDB)

| Collection | Holds | Key rule |
|---|---|---|
| users | name, display name, avatar, role, time zone, country, region, trial start (no email) | |
| sessions | token hash, user | unique token |
| links | from, to (once accepted), type referee/partner/friend, link hash, expiry | link used once |
| days | user, local date, minutes per app, limit, per-app limits, off day, **every session** (app, start time, seconds), received at | unique user + date. **Kept forever** (owner, 29 December); removed only when the person deletes their account |
| devices | user, push token | |
| consents | user, wall, boards, text version, time | append only |
| boards | scope, place, period, metric, ranked rows | rebuilt until closed |
| challenges, entries | kind daily/weekly/annual, dates, rule; who joined | one entry per person |
| awards | user, board or challenge, rank, period, stats at the time | never edited |
| reports, blocks, messages, feedback | moderation and chat | |
| subscriptions | user, plan, state, expiry | written by webhook only |
| rates | request counts per caller | expire by themselves |

## 7. Ranking

Not only the lowest time. Boards offer: least time (default for friends), most improved against the person's own 14-day average, and longest streak. A day with no data does not count as zero, and someone with missing days is left out of that period's ranking. Periods use each person's own time zone.

## 8. Tasks

### Phase 1A: Server skeleton and MongoDB

Nothing in the app changes yet.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P1-01 | [x] | Serverless API project: TypeScript, Hono, `GET /health`, run by one Netlify function (changed from a Fastify server) | server/, server/netlify/functions/api.ts | Function entry answers /health | none |
| P1-02 | [x] | Keep the app build blind to the server: exclude `server/` from the root tsconfig and Metro | tsconfig.json, metro config | Root type check and APK build still pass | P1-01 |
| P1-03 | [x] | Read settings from environment variables; add `.env.example`; ignore `.env` | server/src/env.ts, .gitignore | Server refuses to start and names the missing variable | P1-01 |
| P1-04 | [~] | MongoDB connection with the official driver; /health reports database state | server/src/db.ts | Connects to the owner's Atlas cluster (tested against MongoDB 8 in CI only) | P1-03, O-1 |
| P1-05 | [x] | Types for every collection in section 6 | server/src/models.ts | Type check passes | P1-01 |
| P1-06 | [x] | Create indexes (unique email, unique user+date) at start-up | server/src/db.ts | Indexes exist; running twice is harmless | P1-04, P1-05 |
| P1-07 | [x] | Request validation and one error format for all routes | server/src/http.ts | Bad input returns 400 with a readable message | P1-01 |
| P1-08 | [x] | Test setup with `node:test` against a throwaway database | server/test/ | `npm test` passes | P1-04 |
| P1-09 | [x] | Workflow that type checks and tests the API on each push | .github/workflows/server.yml | Green run | P1-08 |
| P1-10 | [-] | Put the API on Netlify (base directory `server`) and set `MOMI_API_URL` in GitHub (skipped for now: owner chose direct MongoDB, `src/direct/`) | server/README.md | /health is up over HTTPS | P1-04, O-2 |

### Phase 1B: Accounts

No emails, codes or passwords (owner, 29 December). The phone gets an account by itself and keeps a secret token.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P1-11 | [x] | `POST /accounts`: make an account for this phone, return a token; store only its hash | server/src/routes/accounts.ts | Tests pass | P1-06, P1-07 |
| P1-12 | [-] | Dropped: verifying email codes | server/src/routes/auth.ts | Tests: right, wrong, expired, reused | P1-11 |
| P1-13 | [~] | Limit how fast one address can create accounts and try invite links | server/src/limit.ts (counted in MongoDB) | Too many tries are refused | P1-11 |
| P1-14 | [x] | Auth middleware, `GET /me`, `PATCH /me` (name, avatar, answers, role, time zone) | server/src/routes/me.ts | Tests cover no token, bad token, update | P1-11 |
| P1-15 | [x] | `DELETE /me`: remove the account and everything linked to it | server/src/routes/me.ts | Test finds no leftover documents. Extend it with every new collection | P1-14 |
| P1-16 | [~] | App API client: base URL, token kept in secure storage, timeouts, offline errors | src/api/client.ts | Calls /health from the app | P1-11 |
| P1-17 | [-] | Dropped: sign-in screen | src/screens/Account.tsx, App.tsx | Works on a real phone | P1-12, P1-16 |
| P1-18 | [~] | Keep `userId` in app state; keep working offline when signed in | src/context/MomiContext.tsx, src/types.ts | Survives restart and airplane mode | P1-16 |
| P1-19 | [~] | Existing installs get an account silently, keeping all local history and the trial dates (built, not tried on a phone) | MomiContext.tsx, store.ts | Upgrade over the old APK loses nothing | P1-18 |
| P1-20 | [-] | Dropped: "Log in" keeps opening what is on the phone (see D-9) | src/screens/Screens.tsx | A new phone gets the profile back | P1-18 |
| P1-21 | [~] | Log out clears the token; "Erase everything" also calls `DELETE /me` after confirming | src/screens/Settings.tsx | Server account is gone | P1-15, P1-18 |

### Phase 1C: Sync

The phone stays the source of the measurements. The server keeps a copy.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P1-22 | [x] | `PUT /stats/days`: save up to 31 days (per app minutes, limit, limits, off day), safe to repeat | server/src/routes/stats.ts | Sending twice makes no duplicates (CI green)| P1-14 |
| P1-23 | [x] | Refuse impossible values (over 1440 minutes a day, future dates) and record server time | server/src/routes/stats.ts | Tests pass (CI green) | P1-22 |
| P1-24 | [~] | Upload `state.log` changes when the app opens and when usage refreshes | src/sync.ts, MomiContext.tsx | Today appears in the database (written; needs a live server and a phone to see it) | P1-18, P1-22 |
| P1-25 | [~] | Retry queue for offline days | src/sync.ts | Days offline arrive later (a day that fails is sent again on the next pass; untested offline) | P1-24 |
| P1-26 | [~] | Background upload so the referee hears even when Momi is closed (done with a 15 minute background task, `src/background.ts`) | modules/momi-usage (LimitService.kt) | Data arrives with the app closed for a day | P1-25 |
| P1-27 | [!] | Restore history on a new phone: blocked, there is no way to prove who someone is (D-9) | stats.ts, src/sync.ts | Streaks return after reinstall | D-9 |
| P1-28 | [~] | Replace every "stays on this phone / nothing is uploaded" text with the truth: what is saved, who sees it, how to delete | Settings.tsx (privacy, log out, erase); search for "this phone" | No false claim left | P1-24 |
| P1-29 | [~] | Write the privacy policy page and link it in the app and at sign-up | server/public/privacy.html, Settings.tsx | Link opens; owner approves wording | P1-28 |

### Phase 1D: Every data point, the calendar, and keeping it all (owner, 29 December)

The phone reads **every session** (when an app came to the front and for how many seconds) from Android's usage events, not only minutes. Android keeps these events for only about a week, so the server keeps them for good and the phone keeps a recent cache (D-12). From sessions the app works out, per app and per day, week, month or year: time, opens, sessions, longest, shortest, average and median session, first and last open, busiest hour, minutes per hour of the day, and the longest stretch without it. Every number on every screen comes from the same functions (P1-32).

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P1-30 | [~] | Native: `Usage.sessions(days)` returns each session (app, start, seconds) for each day. Web preview returns sample sessions | modules/momi-usage (Usage.kt, module, index.web.js) | Real phone returns sessions that add up to the minutes already shown (Kotlin compiles: APK build green in CI; a phone run is pending) | none |
| P1-31 | [x] | Server keeps sessions on each day, up to 3000 a day, and returns any stretch of up to a year with `GET /stats/days?from&to` | server/src/routes/stats.ts, models.ts | Test: sessions saved, returned, other people cannot read them | P1-22 |
| P1-32 | [x] | One set of functions that turns days into every data point (list above) for a day, several days, a week, a month, a year. Unit tests | src/insights.ts | Tests cover empty days, one session, sessions over midnight, TikTok's two package names (6 tests pass; run `server/node_modules/.bin/tsx --test test/insights.test.ts`, not in CI yet) | P1-30 |
| P1-33 | [~] | Upload sessions with the days (extends P1-24) and fetch older days back from the server when the calendar asks for them | src/sync.ts | A day older than the phone's cache opens from the server | P1-24, P1-31, P1-32 |
| P1-34 | [~] | Phone cache: keep the last 90 days in full on the phone; older days come from the server, and show a note when offline | src/store.ts, history.ts | Airplane mode still shows the last 90 days | P1-33 |
| P1-35 | [~] | Own calendar component (Momi's design, not the system picker): pick one day, several days, a week, a month, a year or a custom range; shows which days have data | src/components/Calendar.tsx | Every pick returns a from-to range (component and range helpers written; not shown on any screen yet, so not looked at on a phone or in the web preview) | P1-32 |
| P1-36 | [~] | Progress tab uses the calendar: charts, totals, breakdown and every data point cover the chosen range (bars by day, by week, by month or by year as fits) | src/screens/Progress.tsx | A week, a month and a year all draw and add up (written; not looked at: the web preview does not build here, see change log) | P1-35, P1-33 |
| P1-37 | [~] | Tapping an app card on Home opens that app's week analysis with every data point, and a day tap inside it opens that day (opens, sessions, longest, shortest, time of day) | Progress.tsx, Screens.tsx | Matches the numbers from P1-32 | P1-36 |
| P1-38 | [~] | Add the same data points to the weekly view for all apps | Progress.tsx | Shown for the week and for one app | P1-36 |
| P1-39 | [~] | Referee screen uses the same calendar and data points for the other person | Progress.tsx | Real data of the other person | P1-36, P2-17 |

### Phase 2A: Choosing a role at sign-up

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P2-01 | [~] | Add `role` (`user` or `referee`) to app state (existing installs are `user`) | src/types.ts, MomiContext.tsx | Type check passes | P1-18 |
| P2-02 | [~] | New screen after "Sign up": "I'm here for my own screen time" or "I'm a referee" | src/screens/Role.tsx, App.tsx | Choice is saved and sent to the server | P2-01 |
| P2-03 | [~] | Teach Back about the new screens (the order is written twice: `turnBack` and `goBack`) | MomiContext.tsx | Hardware Back walks both flows correctly | P2-02 |
| P2-04 | [-] | Also offer "I'm a referee" on the log-in screen | Account.tsx | Reaches the referee flow | P2-02 |

### Phase 2B: Normal user onboarding

Keep today's flow. Only add what is listed.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P2-05 | [-] | Dropped: sign-in step | Screens.tsx, MomiContext.tsx | A new user ends signed in | P1-17, P2-02 |
| P2-06 | [~] | **Together** and **With a referee** show an invite button; Continue stays off until the link has been shared. On my own has none | Screens.tsx (Screen4Referee, ScreenPlan) | Cannot pass without sharing | P2-09 |
| P2-07 | [~] | Word the invite screen and message for each choice (partner or referee) | Screens.tsx | Both read correctly | P2-06 |
| P2-08 | [~] | Same invite button in Settings | Settings.tsx | Invite, see who joined, remove | P2-06 |

### Phase 2C: Links and invites

Invites are links the person shares themselves (WhatsApp, Signal and so on) through the phone's share sheet. A link works for one person only.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P2-09 | [x] | `POST /invites`: a single-use link that expires after 7 days | server/src/routes/links.ts | Tests pass | P1-14 |
| P2-10 | [x] | Accept and remove; a link already used, expired or your own is refused | links.ts | Tests cover each refusal | P2-09 |
| P2-11 | [~] | `GET /i/:token`: web page that opens the app, or says to install it first | server/src/routes/links.ts | Opens the app on a phone | P2-09 |
| P2-12 | [~] | App: share the link with the phone's share sheet; open `momi://invite/<token>` links | src/api, Screens.tsx, app.json | Arrives in WhatsApp and opens the app | P2-09, P1-16 |
| P2-13 | [~] | Show who has joined; remove them | Settings.tsx | Matches the server | P2-10, P2-12 |
| P2-14 | [~] | Allow several referees | types.ts, Settings.tsx | Add and remove two | P2-13 |

### Phase 2D: Referee onboarding and screens

Short: email, name, accept invite, allow notifications. No usage permissions, no paywall.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P2-15 | [~] | Referee flow: name, then notifications | src/screens/RefereeFlow.tsx | No mode, limit, permission or paywall screen appears | P2-02 |
| P2-16 | [~] | Invite step: opening a link shows who sent it; accept it. Without a link, say to open it | RefereeFlow.tsx | Accepting opens referee home | P2-12, P2-15 |
| P2-17 | [x] | `GET /people/:id/days?from&to` (any stretch up to a year, replaces the planned `/week`), allowed only with an accepted link; totals per app per day, never sessions (D-11) | server/src/routes/people.ts | Tests cover refusal (CI) | P2-10, P1-22 |
| P2-18 | [x] | App: build a `Subject` from that route (type is in Progress.tsx) | src/subject.ts, `personDays` in src/api.ts | Returns seven days per app (3 unit tests; not yet called by a screen) | P2-17 |
| P2-19 | [~] | Referee home: pass the Subject to `PersonProgress` | Progress.tsx, App.tsx | Shows the other person's real data, reloads by itself every minute and when the app returns to the front (written; needs a live server and two phones to see) | P2-18 |
| P2-20 | [~] | Switch between several people | Progress.tsx | Picker works | P2-19 |
| P2-21 | [~] | Referee tab bar: Home, Notifications, Profile (plus Community as decided in D-4) | BottomTabBar.tsx | No user-only screens reachable | P2-19 |
| P2-22 | [~] | Referee profile: name, avatar, people, delete account | Settings.tsx | No limit or blocking settings | P2-21 |
| P2-23 | [~] | "Track my own screen time" in referee profile runs user onboarding and keeps the referee tab | MomiContext.tsx, BottomTabBar.tsx | One tap switches view, no log out | P2-21 |

### Phase 2E: Push notifications and reports

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P2-24 | [-] | Set up Firebase and Expo push for Android (no Firebase: local notifications from `src/background.ts`) | app.json, server/README.md | A test push arrives | O-4 |
| P2-25 | [-] | Save the device push token on the server; remove it at log out (dropped: owner will not use Firebase; local notifications instead) | src/push.ts, server/src/routes/devices.ts | Token stored | P2-24, P1-14 |
| P2-26 | [-] | Server function that sends a push and drops dead tokens (dropped: owner will not use Firebase; local notifications instead) | server/src/push.ts | Test with a fake sender | P2-25 |
| P2-27 | [~] | Tell the referee when a person is out of order: "over" the limit and "bad" (twice the limit, 6 hours in a day, or 3 hours in one app), each once a day, "bad" may follow "over". Checked inside `PUT /stats/days` right after the days are saved, so no timer is needed; what was sent is kept in MongoDB (`notified`: person, referee, date, kind, unique) | server/src/alerts.ts, routes/stats.ts, server/src/push.ts | Rules and wording done and tested (`server/test/alerts.test.ts`, 8 pass). Left: the `notified` collection and index, calling it from the upload, sending | P2-26, P2-10, D-13 |
| P2-28 | [~] | Summary to referees once a day: one Netlify scheduled function that runs every hour and sends at 20:00 in the referee's own time zone (a second at 08:00 if they choose); late runs still send within 3 hours, never at night; sent slots kept in MongoDB. Rules: `summaryDue`, `summaryText` (done as a local notification on the referee phone in src/background.ts, no server; not tried on a phone) | src/background.ts | Sent once per slot (rules tested in `alerts.test.ts`) | P2-26, D-13 |
| P2-29 | [~] | Tapping a push opens the referee view of that person, whatever view was last open (built in src/background.ts; unit tests pass, not tried on a phone) | src/push.ts, App.tsx | Works with the app closed. The tap handling exists (P2-32): send `data: { url: 'momi://watch/<userId>?name=<name>' }` | P2-27, P2-19 |
| P2-30 | [~] | Silent for 3 days: tell the referee the person has stopped reporting (built in src/background.ts; unit tests pass, not tried on a phone) | server/src/jobs/silent.ts | Says "stopped reporting", not "deleted" | P2-26 |
| P2-31 | [x] | Update "How Momi works" and notices that still mention the email app | Settings.tsx, notices.ts | No mention left | P2-27 |
| P2-32 | [~] | A tap on a notification or link opens its own screen, also from a closed or long-idle app (it used to land on home) | App.tsx, src/links.ts, src/push.ts, RefereeFlow.tsx, Alerts.kt | 4 unit tests and `tsc` pass; the native alerts and a real cold start are untested (need the APK) | P2-19 |

### Phase 3: Subscription

Everyone who tracks their own screen time pays. Referee-only accounts never see a paywall.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P3-01 | [ ] | RevenueCat and Play products: monthly and annual (owner, 31 December: payments come later, do not start yet) | server/README.md | Products load in a test build | O-5 |
| P3-02 | [ ] | Add the RevenueCat library; identify it with our `userId` | package.json, src/billing.ts | Build passes | P3-01, P1-18 |
| P3-03 | [ ] | Paywall shows real store prices and buys | Flow.tsx (ScreenPaywall) | Test purchase unlocks | P3-02 |
| P3-04 | [ ] | Lock after the 7-day trial unless subscribed | MomiContext.tsx (`locked`) | Expired locks, subscribed does not | P3-03 |
| P3-05 | [ ] | Restore purchases and manage subscription | Settings.tsx | Restore works after reinstall | P3-03 |
| P3-06 | [ ] | RevenueCat webhook keeps subscription state on the server | server/src/routes/billing.ts | Signature checked; state updates | P3-01 |
| P3-07 | [ ] | Skip every paywall and trial notice for referee-only accounts | MomiContext.tsx, notices.ts, store.ts | Referee never sees one | P2-15, P3-04 |
| P3-08 | [~] | The trial cannot be restarted by reinstalling or signing in again | server/src/routes/me.ts | Server keeps the first trial date | P1-19 |

### Phase 4A: Sharing consent

Build this before anything public.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P4-01 | [x] | Consent record: wall on/off, leaderboards on/off, time, text version | server/src/routes/consent.ts | Every change is kept | P1-14 |
| P4-02 | [x] | Public profile: display name and avatar only; name filter | me.ts | No email or real name leaves the server | P1-14 |
| P4-03 | [x] | Opt-in screen listing exactly what others will see | src/screens/Consent.tsx | Nothing is pre-ticked | P4-01 |
| P4-04 | [~] | Opt out: remove their wall entries at once and close the wall to them (opting out leaves every board and the wall at once, and closes the wall to them) | consent.ts, Settings.tsx | Disappears immediately | P4-03 |
| P4-05 | [x] | Community data (country, region) asked once, optional, editable | Consent.tsx, me.ts | Saved | P4-02 |

### Phase 4B: Friends and leaderboards

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P4-06 | [x] | Friend invite, accept, remove (link type `friend`) | links.ts | Tests pass | P2-10 |
| P4-07 | [x] | Score functions: least time, most improved against own 14-day average, streak | server/src/score.ts | Unit tests including missing days | P1-22 |
| P4-08 | [~] | Daily job that builds boards for day, week, year; a day closes 48 hours late (server/src/jobs/boards.ts; friends boards are left to P4-09) | server/src/jobs/boards.ts | Same input gives same board | P4-07, P4-01 |
| P4-09 | [~] | `GET /boards` for friends, region, country, worldwide, paged, with "my rank" (built; screen checked in the web preview with sample data, not on a phone or a real database) | server/src/routes/boards.ts | Only opted-in people appear | P4-08 |
| P4-10 | [~] | Leaderboard screen with scope and period tabs (built; screen checked in the web preview with sample data, not on a phone or a real database) | Community.tsx (Screen7Leaderboard) | Real data; placeholders gone | P4-09 |
| P4-11 | [~] | Friends screen: add, list, ranked by least time (built; checked in the web preview with sample data, not on two phones) | src/screens/Friends.tsx | Works on two phones | P4-06, P4-09 |
| P4-12 | [~] | Loading, empty and offline states (built; checked in the web preview with sample data, not on two phones) | Community.tsx | No blank screen | P4-10 |

### Phase 4C: Challenges

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P4-13 | [~] | Challenge model: daily, weekly, annual; start, end, rule (built; database tests run in CI, no real database yet) | models.ts, server/src/routes/challenges.ts | List returns current ones | P4-07 |
| P4-14 | [~] | Job that opens the next daily, weekly and annual challenges (built; database tests run in CI, no real database yet) | server/src/jobs/challenges.ts | Runs twice without duplicates | P4-13 |
| P4-15 | [~] | Join and leave (joining is always optional) (built; database tests run in CI) | challenges.ts | Tests pass | P4-13, P4-01 |
| P4-16 | [~] | Progress and ranking inside a challenge (built; database tests run in CI) | challenges.ts | Matches test data | P4-15 |
| P4-17 | [~] | Challenge list and join button on Community (built; web preview against a stand-in server, not on a phone or a real database) | Community.tsx | Replaces the fixed "7-Day Focus" card | P4-16 |
| P4-18 | [~] | Challenge detail: rules, time left, my progress, top 3 (built; web preview against a stand-in server, not on a phone or a real database) | src/screens/Challenge.tsx | Real data | P4-17 |

### Phase 4D: Stars and badges

A top-3 finish is kept for good.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P4-19 | [~] | When a board or challenge closes, save one award per top-3 person: what, rank, period, their stats then | server/src/jobs/awards.ts | Never changes later; no duplicates (built: `server/src/jobs/awards.ts`, run daily after the boards in `netlify/functions/boards.ts`; titles and top-3 rules tested here, the database test runs in CI) | P4-08, P4-16 |
| P4-20 | [~] | `GET /awards` for me and for a public profile | server/src/routes/awards.ts | Returns the saved stats (built: `GET /awards` and `GET /awards/:userId`, the second only for people who share; database test runs in CI) | P4-19 |
| P4-21 | [~] | Stars and badges on the profile | Settings.tsx, Art.tsx | Count matches the server (built: card on the profile; checked in the web preview against a stand-in server) | P4-20 |
| P4-22 | [~] | Award detail: which challenge or board, when, rank and stats | src/screens/Award.tsx | All four shown (built, screen 23; web preview only) | P4-21 |
| P4-23 | [~] | Push when someone wins (local notification, checked with the background task; push dropped with P2-26; not tried on a phone) | src/background.ts | Arrives once | P4-19, P2-26 |

### Phase 4E: Wall of Shame

A section inside Community. You see it only if you share.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P4-24 | [x] | `GET /wall`: most time, getting worse fastest, worst per app; refuse anyone not opted in | server/src/routes/wall.ts | Test: opted out gets 403 (built; database test passed in CI) | P4-01, P4-07 |
| P4-25 | [~] | Wall of Shame: one card on Community that opens its own page, locked until you share (owner, 30 December: a card, not a section) | Community.tsx, src/screens/Wall.tsx | No data loads before opt-in (built; web preview against a stand-in server) | P4-24, P4-03 |
| P4-26 | [~] | A person's wall page: time today against the past, a year at this pace, top 3 apps with total, times opened, average and longest (owner, 30 December) | Wall.tsx, server/src/person.ts, src/shameText.ts | Every number from their phone (built; web preview with sample numbers) | P4-25 |
| P4-27 | [~] | Headlines that match how bad it was; no slurs (neutral headlines are in src/shameText.ts; owner has not approved them) | server/src/headlines.ts | Owner approves the list | P4-24 |
| P4-28 | [~] | Report and block a person (built; database test runs in CI) | server/src/routes/moderation.ts, Wall.tsx | Blocked people vanish both ways | P4-26 |
| P4-29 | [~] | Review queue for reports and a way to remove someone (a script the owner runs, `npm run reports` in server/; no admin route, so no admin secret anywhere) | server/src/review.ts, server/scripts/reports.ts | Owner can act on a report | P4-28 |
| P4-30 | [~] | "Left the app" post for an opted-in person silent for 3 days: kind if they had improved (on the Wall of Shame page, needs consent wording version 3; owner to approve the words; not tried on a phone) | server/src/routes/wall.ts | Covered by the consent text; says "stopped reporting" | P2-30, P4-24 |
| P4-31 | [~] | Rotating challenges from a large catalogue (every 3 hours, day, week, month, year), per app and all apps, with people counts, each on Community behind one Challenges card (owner, 30 December) | server/src/catalog.ts, progress.ts, src/screens/ChallengeList.tsx | Picks change on their own timeline; progress from real sessions (built; database test in CI, not on a phone) | P4-15 |

### Phase 5: Feedback, ratings, sharing, community chat

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P5-01 | [~] | Feedback as a chat: send, see own messages and replies (built as screen 27, from Profile; not tried on a phone) | server/src/routes/feedback.ts, src/screens/Feedback.tsx | Round trip works | P1-14 |
| P5-02 | [~] | Owner can list feedback and reply (a script the owner runs, `npm run feedback` in server/; no admin route) | server/src/inbox.ts, server/scripts/feedback.ts | Reply shows in the app | P5-01 |
| P5-03 | [~] | Official in-app rating prompt after a good moment (7 days in a row within the limit; at least 120 days apart; 3 times at most; the store decides if a box shows; not tried on a phone) | src/rating.ts | Asked at most as the store allows | none |
| P5-04 | [~] | Show the store rating in the app (owner, 31 December: yes). Only the real number: the owner copies it from Play Console into MongoDB, `settings` collection, `{ _id: 'storeRating', average, count }`; nothing shows without it (built; untested on a phone) | server/src/routes/rating.ts, src/components/StoreRating.tsx | Real number or nothing | O-6 |
| P5-05 | [~] | Share cards for streaks, ranks and awards | src/share.ts | Image shares from the phone | P4-21 |
| P5-06 | [x] | Community chat: messages API with rate limit | server/src/routes/chat.ts | Tests pass | P4-28 |
| P5-07 | [~] | Community chat screen with report and block | src/screens/Chat.tsx | Two phones talk | P5-06 |

### Phase 6: Release and iPhone

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P6-01 | [ ] | Encrypted transport, access checks and rate limits reviewed on every route | server/ | Written checklist, no open item | Phases 1-5 |
| P6-02 | [ ] | Database backups and error logging without personal data | server/ | A restore has been tried | P1-10 |
| P6-03 | [ ] | Play Console: data safety form, account deletion link, permission declarations | docs/ | Accepted | P1-29 |
| P6-04 | [ ] | Test the whole app on a low and a mid Android phone (animated avatars included) | n/a | Findings logged | Phases 1-5 |
| P6-05 | [ ] | Ask Apple for the Family Controls entitlement (start early) | n/a | Request sent | O-7 |
| P6-06 | [ ] | iPhone spike: what can be blocked and measured with Screen Time APIs, and uploaded | docs/IPHONE.md | Yes/no per feature | P6-05 |
| P6-07 | [ ] | iPhone native module, split into tasks after the spike | modules/momi-usage/ios | New tasks written | P6-06 |

### Owner's jobs (agents cannot do these)

| ID | Status | Needed from the owner |
|---|---|---|
| O-1 | [ ] | MongoDB Atlas cluster and connection string |
| O-2 | [ ] | Netlify account (free plan), connected to this GitHub repository |
| O-3 | [-] | Dropped: no email sending |
| O-4 | [-] | Firebase project for Android push (not needed) |
| O-5 | [ ] | Google Play Console and RevenueCat accounts |
| O-6 | [x] | **Decided 31 December (owner): yes, show the store rating in the app.** See P5-04 |
| O-7 | [ ] | Apple developer account |

Put keys in Netlify's environment variables. Never paste them into the repository or this file.

### Phase 7: Live sessions (owner, 31 December 2026)

Anything running in the background must be visible on every screen, like a music player: a bar above the tabs with what is running, time left and one button, and a big popup when it starts or stops. `src/components/NowBar.tsx` holds it; each feature below adds one `Session`.

| ID | Status | Task | Where | Done when | Needs |
|---|---|---|---|---|---|
| P7-01 | [~] | Now bar and popup for blocking: on, and paused with countdown and play button (built; type check and web preview, not on a phone) | NowBar.tsx, App.tsx | Seen and resumed on a phone | - |
| P7-05 | [~] | Focus tab: blocking control, layouts for Pomodoro, monk mode and meditation, limited apps card; rounded bottom panel (built; web preview, not on a phone). The timers themselves are P7-02 to P7-04 | Focus.tsx, BottomTabBar.tsx | Checked on a phone | P7-01 |
| P7-06 | [~] | Website blocking: list of sites on Focus and Profile, blocked in the main browsers; not part of sign-up (owner, 31 December) (built; APK not tried on a phone) | SiteService.kt, Settings.tsx, Focus.tsx | A listed site is covered on a phone, and pausing opens it | - |
| P7-07 | [ ] | Momi meditating, without a phone (other friends may follow) | friends art, momi.html (both copies) | Shown on the meditation page | art from owner or approved drawing |
| P7-08 | [ ] | Own icon for the Pomodoro timer | Focus.tsx | Owner approves | - |
| P7-09 | [ ] | Redesign the Pomodoro, monk mode and meditation layouts (owner: current ones are ugly) | Focus.tsx | Owner approves | - |
| P7-10 | [ ] | Focus schedules: block during work or class hours (suggested, not yet approved) | n/a | Owner approves first | - |
| P7-11 | [ ] | Pause before opening: a short wait and a question (suggested, not yet approved) | n/a | Owner approves first | - |
| P7-12 | [ ] | One-minute breathing exercise (suggested, not yet approved) | n/a | Owner approves first | P7-04 |
| P7-13 | [ ] | Bedtime wind-down card on Focus (suggested, not yet approved) | Focus.tsx | Owner approves first | - |
| P7-14 | [ ] | Focus sounds while a timer runs (suggested, not yet approved) | n/a | Owner approves first | P7-02 |
| P7-15 | [ ] | Phone-free challenge with a share card (suggested, not yet approved) | n/a | Owner approves first | - |
| P7-02 | [ ] | Pomodoro timer (listed on Focus as layout only, no functionality yet): 25 minutes work, 5 minutes break, 4 rounds, then a longer break. Limited apps are blocked during work and open on the break (owner, 31 December). Work: timer that keeps running with the app closed; blocking during work rounds in the Android service; start, stop and round count on the Pomodoro page; countdown in the Now bar with start and stop popups; notification when each round or break ends | Focus.tsx, NowBar.tsx, LimitService.kt, MomiContext.tsx | On a phone: apps blocked while working, open on the break, timer survives closing the app | P7-01; owner still to give the length of the longer break |
| P7-03 | [ ] | Monk mode, shown in the Now bar with start and stop popups | NowBar.tsx | Bar and popups work while it runs | P7-01, owner's details |
| P7-04 | [ ] | Meditation timer, shown in the Now bar with start and stop popups | NowBar.tsx | Bar and popups work while it runs | P7-01, owner's details |

## 9. Open decisions for the owner

Build the suggestion only after the owner agrees.

| # | Question | Suggestion | Blocks |
|---|---|---|---|
| D-11 | **Decided 29 Dec (owner took the suggestion):** referees get totals and per-app numbers per day; full sessions and times of day only for the person themselves | | P1-39, P2-17 |
| D-13 | **Decided 30 Dec (owner):** a referee is never pushed for every change. They get one summary a day (evening by default, a second in the morning if they choose) and an alert only when the person is clearly out of order or really wasting time: over the limit, or really bad. All of it runs as Netlify functions and MongoDB, nothing else (rule 3) | | P2-27, P2-28 |
| D-14 | **Decided 30 Dec (owner):** a wall page shows that person's gender, top apps, times opened and visit lengths, to others who share too. The opt-in wording lists this (version 2); an earlier yes does not count | | P4-26 |
| D-12 | **Decided 29 Dec (owner took the suggestion):** phone keeps 90 days in full, older days come from the server, which keeps everything forever | | P1-34 |
| D-1 | Keep $4.99 / $29.99 and the 7-day trial? | Keep | P3-01 |
| D-9 | With no email or sign-in, a new phone or reinstall starts a new account and loses history, links and awards. Add "Sign in with Google" later? | Yes, as optional backup | P1-27 |
| D-10 | Is one tap on Share enough to continue, or must the other person accept first? | Sharing is enough | P2-06 |
| D-3 | **Decided 30 Dec (with D-7): yes, separate.** Do leaderboards have their own opt-in, apart from the wall? | Yes | P4-01 |
| D-4 | Can a referee-only account see Community and the wall? It has no stats to share | Leaderboards no, wall no, until they track their own time. The first brief said referees could view the wall | P2-21, P4-24 |
| D-5 | What is a star and what is a badge? | A star per top-3 finish; one badge per board or challenge type | P4-19 |
| D-6 | Strong language in wall headlines? | Opt-in, adults only | P4-27 |
| D-7 | **Decided 30 Dec (owner asked the agent to decide): 13 to share, 18 for strong language.** Minimum age? | 13; 18 for strong language | P4-03 |
| D-8 | Must a Together partner also subscribe? | Yes, they track their own time | P3-07 |

## 10. Change log

| Date | IDs | Change | Tested |
|---|---|---|---|
| 2027-01-02 | Home page: the bear's outline is gone from behind Momi and the leaves are whole on both sides. Web preview only |
| 2027-01-02 | Home page: the live Momi sits where the bear was, with the same breathing, clouds, leaves and bubbles. Web preview only |
| 2027-01-02 | Home page: Pause blocking, Blocked websites and Limited apps use the same card as the ones above, with the owner's three pictures. Web preview only |
| 2027-01-02 | Home page: the four pale bubbles are back behind the bear, now floating slowly. Web preview only |
| 2027-01-02 | Tab bar: Progress and Community swapped. Home page cards a little shorter and wider (less space at the screen sides). Web preview only |
| 2027-01-02 | P7-05 | Owner: a smaller bear, higher up; the Screen time card’s background is the Meditation card’s own, with the lotus filled in | `tsc`; seen in a browser, not on a phone |
| 2027-01-02 | P7-05 | Owner: his phone, clock and hourglass picture is on the Screen time card; the phone icon on that tab leans | `tsc`; seen in a browser, not on a phone |
| 2027-01-01 | P7-05 | Owner: the Screen time tab icon is a phone; the Screen time card is the Meditation card’s own picture with the lotus taken out and Momi on her phone in its place | `tsc`; seen in a browser, not on a phone |
| 2027-01-01 | P7-05 | Owner: tabs keep their places. **Screen time** (hourglass) is first; **Home** keeps the lotus in the middle. The first card reads “Screen time”. This replaces the row below on icons and order | `tsc`; seen in a browser, not on a phone |
| 2027-01-01 | P7-05 | Owner: the Focus tab is now **Home** (house icon, opens first; screen 29, `src/screens/Home.tsx`). The old Home is the **Screen time** tab (hourglass icon; screen 5), in the middle. Older rows that say “Focus tab” mean today’s Home | `tsc`, app tests; seen in a browser, not on a phone |
| 2027-01-01 | P7-05 | Owner: a Doomscrolling card, same design, first on the Focus tab; it opens Home, where the screen time is | `tsc`; tap and look seen in a browser, not on a phone |
| 2027-01-01 | P7-05 (look) | Owner: Focus keeps its own lotus and “MOMi” header, with the soft edge under it; the tab bar has no underline, its earlier spacing, and the fade above it on Focus too | `tsc`; seen in a browser, not on a phone |
| 2027-01-01 | P7-05 (look) | Owner chose: Focus cards narrower (610 of 677, was 646) and taller (about 285, was 228), same art and colours, kept in proportion | `tsc`; seen in a browser, not on a phone |
| 2027-01-01 | P7-05 (look) | Owner: Focus cards put back exactly as they were (same art, colours and width). Making them shorter in length and taller is still to do, once the owner has said which way | `tsc`; seen in a browser, not on a phone |
| 2027-01-01 | P7-05 (look) | Owner: not two by two. The four Focus cards are one under another again, narrower and taller than before, picture left and words right, with the full wording | `tsc`; seen in a browser, not on a phone |
| 2027-01-01 | P7-05 (look) | Owner: Focus page colour sampled from the design (status strip follows it); the four cards are narrower and taller, two by two, each picture above its name and line | `tsc`; seen in a browser, not on a phone |
| 2027-01-01 | P7-05 (look) | Owner: the Focus tab lost its “Focus” title and the two lines under it; the meditating bear is bigger | `tsc`; seen in a browser, not on a phone |
| 2026-12-31 | P5-05 | Owner: win cards stacked full width with a share icon; a new streak day or badge opens a full-screen pop-up with glitter, win sound, X and Share. Files: WinCards.tsx, WinPopup.tsx, App.tsx, assets/sounds/win.wav, new expo-audio. Later: avatars on the cards are live on screen; the shared picture stays still | Type check and web export. Pop-up, sound and sharing not tried on a phone |
| 2026-12-31 | P5-05 | Owner: "Your win cards" row on Home between This week and View progress (streak, world week rank, newest 6 badges); hidden when there are none; the open card has an X. No pop-up or sound yet. Files: WinCards.tsx, ShareCard.tsx, Screens.tsx | Type check, Android bundle, web preview with a streak card. Not run on a phone |
| 2026-12-31 | P4-29, P5-02 | Owner asked for an admin screen: web page at `/admin` on the real server only (not in the APK), password of 16+ characters, sign-in limit, one-hour pass, strict CSP, action log. Sees people, days, links, sharing, reports, chat, feedback, blocks, awards, challenges; can remove, restore, delete, moderate, reply. Someone removed can no longer post in chat. Files: server/src/admin.ts, adminPage.ts | 48 server tests; used in a browser against a local server. Not deployed |
| 2026-12-31 | P1-35 | Referee view opens on today (was the last 7 days); a single day is charted with the six before it (`Progress.tsx`) | Type check, app tests, Android bundle. Not run on a phone |
| 2026-12-31 | P5-07 | Chat writing box no longer sits under the fade above the tab bar (`Chat.tsx` bottom padding 30 to 42) | Type check; chat rendered in a browser against a local server. Not run on a phone |
| 2026-12-31 | UI (owner screenshots) | Challenges goal pill see-through; Home’s refresh loader was hidden under the Home background, now on top; no hairline above the tab bar; the strip behind the phone’s buttons takes the colour of what is at the bottom (tabs, wave or sky); privacy policy no longer mentions the direct database connection (owner’s decision; the risk itself remains), its date line lines up with the cards | `tsc`; browser preview only, the phone strip and hairline need a phone |
| 2026-12-31 | UI (owner) | Feedback chat no longer shows a counter or the daily limit; the Challenges card types its goals with no bolt, tick or cursor. The user’s chat picture is their profile picture | `tsc`; both screens seen in a browser, not on a phone |
| 2026-12-31 | P5-01, P5-02, P4-25 (look) | Owner: the Community card for the Wall of Shame is a cream brick wall instead of the night one (name stays "Wall of Shame"). Feedback chat on Profile; the owner answers with `npm run feedback`; deleting an account deletes its messages | `tsc` app and server, app tests, server tests with MongoDB in CI; both screens seen in a browser, not on a phone |
| 2026-12-31 | P4-23, P4-29, P4-30 (P2-28 row) | A winner gets one phone notification that opens the award. The wall says who "stopped reporting" after 3 quiet days (consent version 3; kind if they had cut down). Owner reviews reports with `npm run reports` in `server/` and can remove someone for good. P2-28 was already built locally; row corrected | `tsc` app and server, app tests; server tests with MongoDB in CI; nothing tried on a phone |
| 2026-12-30 | Web preview | The blank page was `useLastNotificationResponse` throwing in a browser; skipped on web (`App.tsx`). Screens marked "web preview does not build" (P1-36) can now be looked at | Type check; home, progress, community, referee view and sharing screen rendered in a browser; Android bundle. Not run on a phone |
| 2026-12-30 | P4-03, P4-05 | "What you share" screen (Profile settings and Community): two switches, off by default, lists what others see, display name, country (prefilled from sign-up) and optional region. Under 13 cannot switch on (checked in the app only; age is self-declared). Files: src/screens/Consent.tsx, api.ts, Settings.tsx, Community.tsx, server names.ts, accounts.ts | 19 server tests; screen loaded on its own in a browser against a local server and MongoDB (save on, then off); Android bundle. The full web preview is blank at f9c776d too, cause not found. Not run on a phone |
| 2026-12-30 | P4-06, P4-07 | Friend invites (`type: friend`, `GET /friends`, remove with `DELETE /links/:id`; friends are not in `/links` and see no usage) and score functions (`server/src/score.ts`; most improved needs 7 of the 14 earlier days; off days keep a streak, as in the app). Skipped P4-03 (waits on D-7) and P4-05 (same screen) | Server tests on a local MongoDB, type check. No screen uses these yet; not run on a phone |
| 2026-12-30 | P4-01, P4-02 | `GET/PUT /me/consent` (append only, both off by default, removed with the account), `GET /profiles/:id` (display name and avatar only; self, linked or opted in), display name filter with `obscenity`. Files: server/src/routes/consent.ts, names.ts, accounts.ts, app.ts, test/consent.test.ts. The boards opt-in is stored separately as the task says; D-3 is still the owner's | 15 server tests on a local MongoDB, 25 app tests, type checks, Android bundle. No screen calls these yet (P4-03); not run on a phone |
| 2026-12-27 | all | First draft of this plan. No code changed | n/a |
| 2026-12-28 | UI fix | Years card: unit centred on number, tighter spacing. Home: title back to "Who’s stealing your time today", clouds and mist removed. Outline bell. Files: Flow.tsx, Screens.tsx, Header.tsx | Type check only; not run on a device |
| 2026-12-28 | AVATARS | 12 animated friends (deer, hippo, lion, bear, peacock, octopus, panda, monkey, polar bear, owl, fox, locked) from the owner's sheets, on Momi's rig and moods. Library: `src/components/avatars.ts`, use `<Momi mood="fox.happy">`. One drawing + rig per file in `friends/` (two copies: `public/`, Android assets), engine in `momi.html`. Edit profile has a Momi / Friends switch; `locked` is in the library but not pickable. Other screens unchanged | Type check, web preview, browser frame checks; not run on a device. Left: sharper source art, device performance check |
| 2026-12-28 | UI fix | Edit profile: Friends tab first and open by default, Momi is the 12th friend. Progress: the app chips filter the whole screen. Background circles removed. Left: match screenshots, referee screen | Not type checked, not run |
| 2026-12-28 | UI, REF | Progress and referee progress screens cloned from the owner's screenshot (`src/screens/Progress.tsx`); one-app view shows only that app; referee screen opens from Progress; new background (`Sky.tsx`). Referee screen shows this phone's data only. Owner chose MongoDB for the backend (not started) | Not type checked, not run |
| 2026-12-28 | UI, REF | Week and referee screens matched to the owner's screenshots: aligned gridlined chart, green trophy, last-week comparison, "Great progress", verified-style day badges, own calendar for past days, app list scrolls after 3, send button removed (old: "Send to my referee" email). Automatic sending is NOT built. Files: Progress.tsx, Art.tsx, Habits.tsx | Type check and web preview with sample data; not run on a device |
| 2026-12-29 | UI | Community and its leaderboard matched to the owner's screenshot (`src/screens/Community.tsx`); smaller app usage text on the referee screen. No member count, partner or rankings until the server exists. Profile not touched | Type check and web preview with sample data; not run on a device |
| 2026-12-29 | PLAN | Version 2: moved to `BUILD_PLAN.md`; removed Bet, Smart Help (with its friction options) and Guardian/kid; every user pays except referee-only; email required for Together and referee; Wall of Shame is opt-in give-and-get (old: referee required, joined automatically); added awards and daily/weekly/annual challenges; MongoDB first; split into small tasks. Owner's words moved to `docs/OWNER_BRIEFS.md`. Pointer comments added to source files | Documents and comments only; type check |
| 2026-12-29 | P1-01 to P1-09 | Server skeleton in `server/`; CI green (type check, tests on MongoDB 8, health check) and APK built. P1-04 waits for Atlas | CI |
| 2026-12-29 | PLAN | Owner: no emails or codes. Invites are shared links, one person each. Old: email sign-in codes and a required referee email | Document only |
| 2026-12-29 | P1-11 to P1-21 (part), P2-01 to P2-16 (part) | Role choice, referee sign-up and simple referee home (`RefereeFlow.tsx`), shared invite links instead of email, `momi://invite/` links, accounts without email (`src/api.ts`), server routes. The app uses the server only when `MOMI_API_URL` is set; until then invites share text with no link. P2-04 dropped: there is no log-in screen | Type checks, web screenshots, Android bundle. Not run on a device or against a live server |
| 2026-12-29 | PLAN, P1-01, P1-13, P2 | Owner: serverless. API rewritten from a Fastify server to Netlify functions (Hono); limits counted in MongoDB. Netlify because Vercel's free plan is non-commercial. Onboarding kept as it was: Momi's speech cards added to the referee steps, invite link sits where the email box was | Local tests, function entry, web screenshots, Android bundle |
| 2026-12-29 | P1-22 | `PUT /stats/days` (`server/src/routes/stats.ts`): up to 31 days, each replaced by user + date so repeats make no duplicates; shape checked with zod. Impossible values and future dates are P1-23, not done. Test added to `server/test/links.test.ts` | Type check passes; test not run locally (no MongoDB here), left for CI |
| 2026-12-29 | P1-22, P1-23 (part), P1-31 (part), PLAN | P1-22 passed in CI. Owner asked for every data point (sessions, opens, time of day, longest and shortest), per-app day analysis from Home, a calendar for day, week, month and year, and stats kept forever. Added Phase 1D (P1-30 to P1-39) and D-11, D-12. Server: sessions stored on each day, impossible values and future dates refused, `GET /stats/days?from&to`. App and native work not started | Type check; server tests green in CI |
| 2026-12-29 | P1-30 | `Usage.sessions(days)` in the Android module (`Usage.kt`, `MomiUsageModule.kt`), same rules as the minutes so they add up; sample sessions in the web preview (`index.web.js`). A session that began before midnight is counted from the day it ended, not split. Nothing in the app calls it yet | Root type check only; Kotlin not compiled here, not run on a phone |
| 2026-12-29 | P1-32, D-11, D-12 | `src/insights.ts`: opens, sessions, longest, shortest, average, median, first and last open, typical first open, minutes per hour, busiest hour, longest break, active days; per app (TikTok's two packages as one), per day, any range. `KNOWN`/`knownId` moved to `src/apps.ts` (no phone code, re-exported by `usage.ts`). Owner decided D-11 and D-12 as suggested | 6 unit tests pass locally; type check; not in CI, not run on a device |
| 2026-12-29 | P1-35 (part) | `src/ranges.ts` (day, week Monday to Sunday, month, year, any stretch; arrows; bars per day, week or month; labels) and `src/components/Calendar.tsx` (modes Day, Week, Month, Year, Days; dots on days with data; nothing before the first day or after today). Progress still uses its old calendar until P1-36 | 5 unit tests pass (`tsx --test test/ranges.test.ts`); type check; component never rendered |
| 2026-12-29 | P1-24, P1-25 (part) | `src/sync.ts` and `src/syncDays.ts`: while signed in, every minute (and when the app comes to the front) the last 7 days go to `PUT /stats/days` with minutes, limits and every session of the apps the person tracks (not other apps). Only new or changed days are sent; a failed send is retried next pass. Sessions older than what Android still holds (about a week) cannot be recovered if the phone was offline longer; the 90-day phone cache is P1-34. `src/api.ts`: `putDays`, `signedIn` | 3 unit tests pass; type check; no server and no phone run |
| 2026-12-29 | P1-30 | APK build with the new session reader passed in CI. Still `[~]` until a phone returns real sessions | CI build only |
| 2026-12-29 | P1-36 (part), P1-35 | Progress tab (`Screen9Progress` in `Progress.tsx`): calendar button and earlier/later arrows pick the days; bars, time saved, breakdown, numbers and comparison with the stretch before all follow the range; one app still limits everything. Bars per day, week or month; the limit line only on day bars. Last 7 days is the default. Minutes for days older than a week come from the saved log. NOT done: the data points from sessions (P1-38), older days from the server (P1-33), the referee screen still has its old calendar (P1-39). `npx expo export --platform web` does not work here (needs react-dom and react-native-web, which are not in package.json), so the screen has not been seen | Type check; range logic has unit tests; screen not rendered, not run on a device |
| 2026-12-29 | P1-37, P1-38 (part) | New `src/components/DataPoints.tsx`: times opened, longest, shortest, average and middle session, first and last opened (usually first opened over several days), busiest hour, longest break, minutes in each hour of the day. Shown on the Progress tab for the chosen days and app (all apps, or the one picked from Home or the chips). Tapping a day bar opens that day. `useSessions()` in `usage.ts` reads the last 7 days of sessions of the tracked apps. Days older than a week say sessions are not on the phone (P1-33 will load them from the server). Not done: the referee view (P1-39) | Type check; screen not rendered, not run on a device |
| 2026-12-29 | P2-17 | `GET /people/:id/days?from&to`: a referee sees the person who invited them, partners see each other, nobody else; same 404 for "no such person" and "not allowed"; sessions are never sent (D-11). Tests: allowed, no link, yourself, a referee's own (nothing to share), signed out, over a year | Type check; tests run in CI |
| 2026-12-29 | P2-18 | `src/subject.ts`: turns the server's days for another person into seven days per app (chosen day first; TikTok's packages merged; a day with no record is 0, not guessed); `personDays()` in `src/api.ts`. File is `src/subject.ts`, not `src/api/subject.ts`, because `src/api.ts` is a file. No screen calls it yet (P2-19) | 3 unit tests (`tsx --test test/subject.test.ts`); type check |
| 2026-12-29 | P2-19 (part) | Referee home: tapping a person opens `WatchedProgress` (`Progress.tsx`), which loads that person's week with `personDays` and draws it with `PersonProgress`, with its own back button. Known gaps: the day picker on that screen still uses the viewer's own saved days, so only today is selectable (P1-39 replaces it with the new calendar); the app does not yet send the person's avatar to the server, so referees see the default picture; hardware Back leaves the referee home instead of going back to the list | Type check; no server, not run |
| 2026-12-30 | P2-19 (part) | `WatchedProgress` in `Progress.tsx` reloads the person's week by itself: every 60 s while the screen shows today, and when the app returns to the front; background reloads are silent. Untested on devices (needs a live server and two phones). Left: live test; push notifications wait for O-4 (Firebase), see D-13
| 2026-12-30 | P2-32 | Cause: nothing listened for taps, and loading the saved state sends anyone away for over five minutes to home. Now one shared target (`src/links.ts`: `momi://go/<screen>?page=`, `momi://watch/<userId>?name=`, or notification data `{ go, page }`, `{ watch }`, `{ url }`) is read by `App.tsx` from `useLastNotificationResponse` (closed, background and open) and from links, only after the state has loaded, and never before sign-up. In-app notices carry their screen (`push.ts`); the phone's own limit alerts open through `momi://go/9` (home 5 for bedtime and the status bar) in `Alerts.kt`; a watched person opens on the referee home (`state.watch`). Tests: `test/links.test.ts` (4 pass), `tsc` clean. Untested: the Kotlin change and a real cold start, so P2-32 stays `[~]`. Left: try it on a phone after the APK builds. Note: `insights`, `subject` and `syncDays` tests do not run under plain `node --test` here (extensionless imports); not changed
| 2026-12-30 | D-13, P2-27 (part), P2-28 | Owner decided when referees are told (see D-13). `server/src/alerts.ts`: `judge` (over / bad), `alertToSend` (once a day per kind), `alertText`, `summaryDue` (the referee's own hour, once per slot, never at night), `summaryText`; the numbers are in one `RULES` object. Pure functions for Netlify functions. Tested: `server/test/alerts.test.ts` 8 pass, `tsc` clean. Left: sending (P2-26 needs the Firebase project, O-4), the `notified` collection, the hourly scheduled function
| 2026-12-30 | P4-19, P4-20 | Awards: `awardClosed` saves one award per top-3 person of every closed board (last 7 days) and closed challenge (last 60 days), once and unchanged (`$setOnInsert` on the unique index), with the number at that time. `GET /awards` (mine: stars, first/second/third counts, list) and `GET /awards/:userId` (404 unless that person shares leaderboards or the wall). Deleting an account removes its awards. The challenge scoring moved to `challengeScores` in `jobs/challenges.ts` so the ranking and the awards use the same code. Tested: 2 pure tests pass, `tsc` clean on server and app; the database test (`test/awards.test.ts`) is skipped without `MONGODB_URI` and runs in CI. Left: P4-21 stars and badges on the profile
| 2026-12-30 | UI fix | Challenge cards looked identical (all purple with a star): each kind now has its own colour, icon and label (daily coral and sun, weekly teal and calendar, yearly violet and trophy; `src/challengeTheme.ts`), on the list and on the detail screen. The Community card "Momi Squad / Online circles are coming soon" was left-over design text, no circles are planned; it opens the leaderboard, so it now reads "Leaderboards / See how you rank with friends and the world"
| 2026-12-30 | Direct mode, P1-19, P1-26, P2-24 | Server routes run in the app against MongoDB (`src/direct/`), local background notifications, silent account for old installs. Owner: add the `MONGODB_URI` secret | Build only; not run against a database |
| 2026-12-30 | P1-28, P1-29 | False "stays on this phone" wording replaced (log out, erase, privacy page). Privacy policy in `src/privacy.ts`, shown in the app from the welcome screen and Profile (`PrivacyPage.tsx`), copy in `server/public/privacy.html` (not hosted). Erase now keeps the phone's data if the online delete fails | Type check and web export; not run on a device. Left: owner approves the wording and gives a contact; host the page before the stores; log out should clear the token (P1-21) |
| 2026-12-30 | Direct mode (build fix) | APK build failed since the MongoDB driver was added: duplicate `META-INF/native-image` files. Excluded them in `plugins/packaging.js`, listed in `app.json` | Checked by the GitHub APK build; not run on a device |
| 2026-12-30 | Back in sign-up (owner report) | Both sign-ups: Back goes to the page before on sign-up pages even when the phone had finished sign-up earlier (`MomiContext.tsx`). The reported app close was not reproduced | Type check; not run on a device |
| 2026-12-30 | UI fixes (owner screenshots) | Referee home matches sign-up; Progress titles in the header (2 lines max); in-app message restyled; no system banner while the app is open; "Pick a lower limit" opens the limits page; tapping outside closes pop-ups; date picker redesigned (Today/week/month/year, tap one or two days) and the date row under the header removed | Type check; not run on a device |
| 2026-12-29 | P2-32 (part) | Owner screenshots, checked against commit 056d356. Added: a notice that arrives while the app is open now shows as Momi's own card at the top (tap opens its screen) instead of nothing; the message pill shows a tick only for saved, removed, paused and back on. Files: App.tsx | `tsc` shows no new errors; not rendered, not run on a phone. Android still draws notifications itself when they come from the watcher service |
| 2026-12-30 | P1-33, P1-34 | Sessions of the tracked apps are saved on the phone, one entry per day, 90 days, with or without an account (`src/storedDays.ts`, rules in `src/dayCache.ts`); the upload sends that saved copy. Progress loads older days from the database (`myDays`, `GET /stats/days`), shows a note when offline or not saved, and "Erase everything" clears the saved days. Daily totals in `state.log` are still kept for good, so streaks are unaffected. Also: the background task now saves before checking for an account | 25 unit tests pass (4 new in `test/dayCache.test.ts`); no new type errors; not rendered, not run on a phone or against the database |
| 2026-12-30 | P1-39 | Referee page (own preview and watched person) uses the date picker: any stretch, app totals and shares, week line or bars, total / daily average / heaviest day / days within limit, per-day limits and days off. Totals only, no sessions (D-11). Files: Progress.tsx, subject.ts, Calendar.tsx | `tsc`, 25 app tests, web export; not looked at on screen, not run with a real linked person |
| 2026-12-30 | P2-14 | Referee settings: invite more than one (each link is one person), list reloads on returning to the app, removing the last one brings back "No referee yet". Server already allowed several. File: Settings.tsx | `tsc`, web export; not run with two real referees |
| 2026-12-30 | P2-20, P2-21 | Watched person page has name chips to switch between people; phone Back returns to the list. Referee-only accounts get Home, Notifications, Profile tabs, no own-limit notices, and a short profile (track my own time, privacy, erase). Name and avatar editing stays with P2-22 | `tsc`, 25 app tests, web export; not run with real linked phones |
| 2026-12-30 | P2-22, P2-23 | Referee profile: name, picture, people with Stop watching, erase. A referee who tracks their own time keeps a Referee tab next to Home, Community, Progress, Profile (`watching`, refreshed from `/links`); accepting a referee invite when already set up opens it | `tsc`, 25 app tests, web build driven in Chromium against a fake API (referee tabs, switching, save, Referee tab). Not run on a phone or a real database |
| 2026-12-30 | P1-39, P2-14, P2-20 to P2-23 (testing) | Driven in Chromium against a fake API: date picker, tap outside, referee notifications, remove a referee, stop watching, track my own, accept an invite. Fixed cut-off chart dates and an off-centre two-line button (Progress.tsx, Common.tsx) | Web only; phone Back, share sheet, real database and notifications not tested |
| 2026-12-30 | P2-29, P2-30 (P2-25, P2-26 dropped) | Local alerts carry the person to open; the referee's phone warns once after 3 silent days. `src/watch.ts`, `src/background.ts`, `test/watch.test.ts`. Tested: 2 new unit tests, `tsc`. Left: try on two phones |
| 2026-12-30 | P4-04, P4-08 | Daily, weekly and yearly boards (world, country, region); opting out or deleting the account removes the person. In direct mode the phone's background check builds them. Tests: `server/test/boards.test.ts` (database part runs in CI). Left: wall, screens (P4-09 on), a real database from a phone |
| 2026-12-30 | P4-09, P4-10 | `GET /boards` (friends and partners, region, country, world; pages; my rank) and the leaderboard screen with scope and period tabs, placeholders removed. Tests in `server/test/boards.test.ts`; web preview screenshots. Left: metric choice (only least time), phone and real database |
| 2026-12-30 | P4-11, P4-12 | `src/screens/Friends.tsx` (invite, ranked list, remove), friend invites accepted without becoming a referee, loading/empty/offline states with retry. Tested: type checks, unit tests, web preview screenshots. Left: two real phones |
| 2026-12-30 | P4-13, P4-14 | Daily, weekly (streak) and yearly (most improved) challenges, `GET /challenges`, opened by the daily job and when listed; Friends now highlights the Community tab. Tests: `server/test/challenges.test.ts`. Left: join, ranking and screens (P4-15 to P4-18); owner to confirm titles and rules |
| 2026-12-30 | P4-15, P4-16 | Join, leave and ranking inside a challenge (finished days only; needs leaderboards opted in). Names capped at 30 in Edit profile too (display name stays 20). Left: screens (P4-17, P4-18), real database |
| 2026-12-30 | P4-17, P4-18 | Challenge list with join on Community (`src/components/Challenges.tsx`, replaces the fixed card) and challenge detail with rules, time left, my progress and top 3 (`src/screens/Challenge.tsx`, screen 22). `GET /challenges` now says which I joined. Tested: `tsc`, server type check and unit tests (database tests run in CI), web preview driven against a stand-in server: list, detail, join, back. Left: a phone and a real database |
| 2026-12-30 | P4-21, P4-22 | Stars and badges card on Profile (`src/components/Awards.tsx`), badge detail (`src/screens/Award.tsx`, screen 23), `src/awardText.ts`. Fixed for direct mode: `GET /awards` used `aggregate`, which the phone's driver lacks, and no phone ever saved awards or closed challenges (`directBoards` now does both). Tested: type checks, unit tests (database tests run in CI), web preview against a stand-in server. Left: a phone and a real database |
| 2026-12-30 | P4-24, P4-25 (P4-04) | `GET /wall` (`server/src/routes/wall.ts`): most time, getting worse, worst per app (TikTok, Instagram, YouTube only, since other apps have no name the server can show), last ranked week, top 10, 403 unless the caller shares. Wall of Shame section on Community (`src/screens/Wall.tsx`), locked until opted in; nothing of others is asked for before that. Tested: type checks, unit tests (database test runs in CI), web preview against a stand-in server. Left: a phone and a real database; report and block (P4-28) before any public release. P4-23 skipped here: it needs the dropped push (could be a local notification) |
| 2026-12-30 | P4-26, P4-31, P4-25 (rework) | Community is three cards: Leaderboards, Challenges, Wall of Shame. Catalogue of rotating goals (3 hourly, 6 daily, 4 weekly, 3 monthly, 2 yearly on show) with people counts and progress; joining a goal needs no sharing; goals give no stars (only the ranked challenges do). Person page (`GET /wall/:userId`). Days now carry app names; today is re-sent every 5 minutes so a finished window can be confirmed. Rotation is by UTC (changes at 3am in Nairobi). Tested: type checks, unit tests, web preview with sample data. Left: a phone and a real database; report and block (P4-28); owner to approve the wording (P4-27) |
| 2026-12-30 | UI (owner screenshot), P4-18 | Community: Challenges card is alive (shaking trophy, glitter, paper falling, goals typed and rubbed out); Wall of Shame card is a night brick wall with WALL and SHAME sprayed on (`src/components/LiveScenes.tsx`). Challenge cards: one calm white look instead of the coral, sun, violet colours (`challengeTheme.ts`), each with its own app's icon (TikTok, Instagram, YouTube, the three for social apps) instead of the Momi avatar (`ChallengeIcon.tsx`). Challenge page: counts (inside now, finished, out) and its own leaderboard for goals too, naming only people who switched leaderboards on and counting the rest as private (server `GET /challenges/:id` adds `counts`, `standing`, `hidden`; `tally` and `standingOrder` in `server/src/progress.ts`); ranked challenges list everyone, not just the top 3; Leave asks first. Tested: type checks, 2 new unit tests (`server/test/standing.test.ts`). Not seen on a phone; the route change is not run against a database; there are no gaming challenges because the catalogue has no gaming apps | 
| 2026-12-30 | UI | Looked at the Community cards and challenge icons in a browser (separate test page, not the app's screens): WALL and SHAME no longer overlap, the trophy and typed goal no longer collide, the social-apps icon is three small icons in one tile. Challenge detail page and the phone itself not looked at | Type check; test page only |
| 2026-12-30 | P4-18, P4-25, P4-09 | Owner: full rankings everywhere with "Find me" and my row highlighted (`src/components/Ranks.tsx`, one view per 20 faces), challenge counts including dropped out and played before, wall shows everyone (up to 500) with totals and every app, characters back on challenges and the wall. Tested: `tsc`, server unit tests, web preview with stand-in data. Left: a phone and a real database; dropouts are only counted from now |
| 2026-12-30 | P4-25 (owner) | Wall "By app" has a tab for every app anyone on the wall has time on, not only three; the tab row scrolls. Unit test added |
| 2026-12-30 | P4-28, onboarding (owner) | Report and block from a person's wall page, unblock on the wall; blocked people are hidden both ways. The years number now types in with its sentence instead of popping in later |
| 2026-12-30 | App icon (owner) | Full icon without the wordmark; it changes with the day (under 80% happy, to the limit surprised, over crying) when Momi is left and on the background check. Fixed: background check called a missing `Usage.days` and crashed before any alert. Left: try on a phone |
| 2026-12-30 | App icon (owner) | New art for the three launcher icons on shiny gradients: green with Momi scrolling (default), orange with Momi bored (near the limit), red with Momi furious (over). The app's own icon is the green one. Rendered from the rig; thresholds unchanged | Looked at as images; not seen on a phone launcher |
| 2026-12-30 | App icon (owner correction) | Default icon back on the original teal; orange and red in their own shades only, with no light streak | Looked at as images; not seen on a phone launcher |
| 2026-12-30 | P2-31, P3-08 | No screen or notice mentions the email app; referee help line updated. Trial start kept by account and by hashed Android id (`POST /me/trial`, `trials` collection), past reminders skipped. Privacy wording extended (owner to approve). P2-28 skipped: owner will not use Netlify | `tsc` app and server, app tests, server tests in CI; reinstall not tried on a phone |
| 31 Dec 2026 | P5-03 | src/rating.ts, src/ratingRule.ts, test/rating.test.ts, MomiContext.tsx, package.json (expo-store-review) | `tsc` and 4 unit tests pass; not tried on a phone or a store build | Owner to approve the "good moment" rule; check on a Play build |
| 2026-12-31 | Owner requests | assets/icons/great.png, src/iconMood.ts, plugins/mood-icons.js, MomiUsageModule.kt, appIcon.ts; avatars.ts, MomiContext.tsx; "MOMI" changed to "Momi" in screens, notices, server pages, app name | New green-gradient launcher icon (after 6 pm, at most half the limit used; the celebrating Momi with the trophy, drawn from the rig on the green gradient); new installs start with a random animated friend, saved choices are kept; spelling Momi everywhere the person reads it. `tsc` (app and server) and all unit tests pass; not seen on a phone | Owner to approve the green rule;  |
| 2026-12-31 | Owner: welcome note, subscription page, P5-04, O-6 | Alex's note on first Home (`WelcomeNote.tsx`, `state.welcomed`): no close or tap-outside, button opens after 10 seconds, Feedback link returns to the note until agreed. Subscription page redesigned like the paywall with trial days left (`Settings.tsx`; `Perks` and `PlanCards` shared from `Flow.tsx`). Feedback button added to the referee profile. Store rating decided (show it); payments postponed | Type check only; not rendered, not run on a phone |
| 2026-12-31 | P5-04 | Rating card on Profile with stars and a "Rate Momi" link to the store (`StoreRating.tsx`), `GET /rating` reads `settings.storeRating`. Hidden until the owner stores a real number (app not on Play yet) | Type check; database test added for CI; not rendered, not run on a phone |
| 2026-12-31 | Owner: subscription page | Settings → Profile → Subscription rebuilt to the owner's approved preview (`Settings.tsx`): large Momi, days left, straight progress bar, free-week day tokens, Yearly/Monthly rows saved on tap, "pay nothing today" card. Replaces the paywall-style version | Type check and app tests; previewed as an HTML replica, not run on a phone |
| 2026-12-31 | P5-06 | Chat API: `server/src/routes/chat.ts` (one room; 500 characters; no links, phone numbers or swearing; per-account limits; no repeats; 3 reports hide a message; 2 hidden in a day mutes), tables and account deletion, privacy wording | All server tests against a local MongoDB; app type check. In the temporary direct mode these rules run on the phone only, so someone with the database login can skip them. Left: chat screen (P5-07) |
| 2026-12-31 | P5-07 | Chat screen (`src/screens/Chat.tsx`, screen 28, a card on Community): join with a display name, one room, press and hold to report, block or delete, rules pop-up | Web preview against a local server and database; not run on a phone. Left: two real phones, check the keyboard on Android |
| 2026-12-31 | P5-05 | Share cards for streaks, ranks and badges (`src/components/ShareCard.tsx`, `src/share.ts`), stills of every avatar in `assets/share/`, new `expo-sharing` and `react-native-view-shot` | Type check; streak card and its sheet in the web preview, rank and badge cards rendered with sample data. Left: the APK build, and sharing on a real phone |
| 2026-12-31 | Admin page restyle | Owner: app colours, Momi on sign-in, tabs, stat tiles, cards. Files: server/src/adminPage.ts, adminArt.ts | Server type check, screenshots with made-up data. Database test skipped |
| 2026-12-31 | P5-05 | Owner: avatars kept inside the circle on share cards, letter spacing removed. File: ShareCard.tsx | Type check, web screenshots of six moods |
| 2026-12-31 | Empty states | Owner: one EmptyState card everywhere there is nothing to list, and the same look on the admin page. Files: EmptyState.tsx, 12 screens/components, adminPage.ts | Type checks, web export, web screenshot of the card alone. Screens not each seen in place or run on a phone |
| 2026-12-31 | Progress screen | Owner: streak card above This week; "Daily dots" renamed "Daily habits"; number lists redrawn as tiles. Files: StatTiles.tsx, DataPoints.tsx, Progress.tsx, Habits.tsx | Type check, web screenshots with sample data. Not run on a phone |
| 2026-12-31 | Progress screen | Owner: "Daily habits" heading the same size as "This week". File: Habits.tsx | Type check, web screenshot |
| 2026-12-31 | Progress screen | Owner: card headings were too big, now 16. Files: Progress.tsx, DataPoints.tsx, Habits.tsx | Type check, web screenshot |
| 2026-12-31 | P7-01 | Now bar above the tabs for blocking on or paused, with countdown, play or pause button and a popup on each change; Phase 7 added for later timers. Files: src/components/NowBar.tsx, App.tsx, Settings.tsx | Type check and web preview; not on a phone. The popup shows only while the app is open |
| 2026-12-31 | P7-05 | Focus tab with blocking card, three tool layouts (not working yet) and apps card; bottom panel rounded and padded. Files: src/screens/Focus.tsx, BottomTabBar.tsx, NowBar.tsx, App.tsx, types.ts | Type check and web preview; not on a phone |
| 2026-12-31 | P7-06 | Website blocking (Android accessibility service), Websites page, entries on Focus and Profile; Focus status card replaced by a Pause blocking card; rows P7-07 to P7-15 added. Files: SiteService.kt, manifest, MomiUsageModule.kt, Settings.tsx, Focus.tsx, MomiContext.tsx, types.ts | Type check, web preview, APK build; not on a phone. Privacy policy text and Play Store declaration for accessibility still needed |
| 2026-12-31 | Owner fixes (Focus, tabs) | Blocking cards sit above "Your limited apps"; blocked-websites card and page redesigned with quick-add; tab bar flat to the edges with the fade again (as before P7-05), status card on its own above it | `tsc`, web export looked at; website blocking itself not tried on a phone |
| 2026-12-31 | Owner design (pause) | New pause card on Focus and new pause page with countdown (`PauseCard.tsx`), also what Profile's row opens; the row itself unchanged | `tsc`, web preview looked at; not on a phone |
| 2026-12-31 | P7-02 (plan) | Owner approved blocking limited apps during Pomodoro work rounds; work listed in the row. Nothing built | Plan only |
| 2026-12-31 | P7-05 (owner design) | Focus tab: lotus icon, active underline, main page matching the owner's sheet (four cards; blocking and apps cards kept below). Bear is cut from the sheet and soft: owner to send full-size art. Inner screens not done; Focus Goals says coming soon |
| 2026-12-31 | P7-05, P7-07 (owner) | The design's meditating bear now breathes and sways (`ZenBear.tsx`); tomato and lotus cards use the design's own art. Cut from a small sheet, so soft until full-size art arrives |
| 2026-12-31 | P7-05 (owner) | Focus page: the design's pale bubbles, soft card panel and wave above the tab bar, fading into the bar. Blocking and apps start below the first screenful |
| 2026-12-31 | P7-05 (owner) | Focus first screen rebuilt on the design's measurements: its own background, bear and card icons; one smooth breathing loop. Lifted from a small sheet, so soft on phones |
| 2026-12-31 | P7-05 (owner) | Focus: fixed header with back chevron and title like other pages, wordmark removed, tab icon is the design's lotus tinted |
| 2026-12-31 | P7-05 (owner) | Tab underline removed. Pause blocking, blocked websites and limited apps are now the same white card as the four tools, with 3D icons; gradient cards and headings gone |
| 2026-12-31 | UI (owner) | Limited apps screen also sets time per app and the daily total (Time limits screen kept); badges and streak are three across; celebration screen is plain white |
| 2026-12-31 | P7-05 | Owner: Focus tab cloned from the new design (`src/components/FocusDesign.tsx`, art in `assets/focus-design.webp` and `zen-*.webp`), settings button replaced by the bell, animals breathe, tab bar matches the design. Pause, blocked websites and limited apps stay below. Tested: `tsc`, web preview compared with the design; not on a phone |
| 2027-01-01 | P7-05 | Owner: Focus tab has a fixed header (mark, MOMi, bell with no circle); title and a bigger bear centred; card chevrons and bottom feature rows removed, card art fades into the space at the same card height. Art: `focus-cards.webp`, `focus-hero.webp`, `focus-mark.webp` replace `focus-design.webp` | Type check of the Focus files; seen in a browser preview. Not run on a phone |
| 2027-01-01 | Home, tabs | Owner: win cards three across; tab bar back to the deeper curve of b48772d, keeping the lotus Focus icon. Files: WinCards.tsx, BottomTabBar.tsx, NowBar.tsx | Type check, web screenshot of Home with one card |
| 2027-01-01 | Tab bar | Owner: undo the curve. Icons as they were in 3dfeb61, flat bar spacing from aef9dd6, running bar separate again. Files: BottomTabBar.tsx, NowBar.tsx | Type check, web screenshot of Home |
| 2027-01-02 | Home (owner) | Restored the files of `8407960` (live Momi where the bear was) as the newest version; the later Home changes are undone | Seen in a browser preview. Not run on a phone |
| 2027-01-02 | Home (owner) | The bear is back at the top with its earlier background, bubbles and breathing (as at `8d6e86b`), replacing the live Momi from `2ad69db` | Seen in a browser preview. Not run on a phone |
| 2027-01-02 | Home (owner) | Taller streak pill with two more beside it: time left (red when over the limit) and time spent today | Seen in a browser preview with sample usage. Not run on a phone |
| 2027-01-02 | Home (owner) | A live sitting friend tops Home: panda first, the next one each time the app is opened or brought back (`SITTERS`), replacing the fixed bear | Type check; first and second opening seen in a browser preview. Not run on a phone |
| 2027-01-02 | Home (owner) | Pause blocking, Blocked websites and Limited apps use the owner's new icons on a plain card (`card-plain.webp`), with no clouds or leaves | Seen in a browser preview. Not run on a phone |
| 2027-01-02 | Home (owner) | Phone icon on the Screen time card, the owner's four app tiles on Limited apps, and the pause card's play triangle in the ring's teal | Type check; seen in a browser preview. Not run on a phone |
