# MOMI API (serverless)

Netlify functions between the app and MongoDB Atlas. There is no server to run or look after, and the app never connects to the database itself.

## Going live
1. In MongoDB Atlas, make a cluster and a database user. Under Network Access allow `0.0.0.0/0` (functions have no fixed address), so use a long random password.
2. In Netlify, add a new site from this GitHub repository with **Base directory** `server`.
3. In the site's environment variables set `MONGODB_URI`.
4. Open `https://<site>.netlify.app/health`; it should say the database is up.
5. In GitHub, set the repository variable `MOMI_API_URL` to that address and build the APK again.

## Working on it
```
npm ci
cp .env.example .env     # your MongoDB connection string
npm run dev              # http://localhost:3000/health
npm test                 # database tests run only when MONGODB_URI is set
```
