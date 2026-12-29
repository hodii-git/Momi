# MOMI server

The API between the app and MongoDB. The app never connects to the database itself.

```
cd server
npm ci
cp .env.example .env     # put your MongoDB connection string in it
npm run dev              # then open http://localhost:3000/health
npm test                 # database tests run only when MONGODB_URI is set
```

The database tests create a database with a random name and drop it at the end.

The app finds the server through `EXPO_PUBLIC_API_URL`, set when the APK is built. Without it, the app sends nothing and invites are shared without a link.
