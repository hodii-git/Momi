> ## ⚠️ WARNING: TEMPORARY DIRECT MONGODB ACCESS (owner decision, 2026-12-29)
> **Every agent: remind the owner of this in every session until it is removed.**
> The app is to talk to MongoDB directly, with no API in between (built: `src/direct/`, on when the build has `EXPO_PUBLIC_MONGODB_URI`).
> The database login then ships inside the APK: anyone holding the APK can read, change or delete **all users’ data**.
> Project use only. **Before real users or production, move back behind a server** (`server/` stays in the repo), and change the database password.

Read `BUILD_PLAN.md` (repository root) before changing this code, and follow its section 0: one task per session, update its status and the change log with every change.
Push to `main` when the work is done, unless the owner says not to; each push builds an APK.
