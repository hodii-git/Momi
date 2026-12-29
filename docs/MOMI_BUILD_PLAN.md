# MOMI Build Plan

The single source of truth for what MOMI will become. Written for AI agents and developers. Draft 1, 27 December 2026, based on `main` at `299e31b`. **Nothing here is agreed until the owner says so** (see section 14).

## 0. Rules for anyone editing this code

1. Read this whole file before changing anything.
2. Every task has an ID and a status box. Update it in the same commit as the code.
   - `[ ]` not started · `[~]` in progress · `[x]` done and tested · `[!]` blocked (say why) · `[-]` dropped (say why)
3. Add a line to the change log (section 15): date, task IDs, what changed, files, how it was tested, what is left.
4. Never tick a task you have not run on a real device or build. Say "untested" instead.
5. Items marked **OPEN** need the owner's decision. Do not decide them yourself.
6. When a requirement changes, edit it and note the old version in the change log. Never silently delete.
7. Every feature must work on Android **and** iPhone. Where iPhone cannot do it, record the gap here and the closest alternative.
8. Pushing to `main` builds an APK (`.github/workflows/build.yml`). Push only when the owner asks.

## 1. What exists today

| Area | State |
|---|---|
| Stack | Expo 58, React Native 0.88, TypeScript. Native Android module `modules/momi-usage` (Kotlin) |
| Modes at sign-up | **On my own**, **Together** (compete and support each other), **With a referee** |
| Blocking | Android usage access + full-screen overlay (`LimitService.kt`) |
| Permissions | Usage access, display over other apps, battery, notifications |
| Referee | An email address; invites and reports open the phone's mail app. No referee account |
| Data | On the phone only (`AsyncStorage`, key `momi.v2`). No server |
| Leaderboard / Community | Screens exist with local data only |
| Payments | Not switched on. Shown: **$4.99 a month** or **$29.99 a year**, 7 days free |
| iPhone | No native usage module. Limits do not work on iPhone today |

Key files: `App.tsx` (router), `src/context/MomiContext.tsx` (state), `src/screens/` (Flow, Screens, Permissions, Settings, Notifications), `src/notices.ts`, `src/push.ts`, `src/usage.ts`.

## 2. Modes

| Code | Working name | What it is | Price |
|---|---|---|---|
| `SOLO` | On my own | Limits and own progress (exists) | OPEN |
| `TOGETHER` | Together | Two or more people compete and support each other (exists). This is the "compete with a friend or brother" idea | OPEN |
| `SHAME` | Wall of Shame | Referee required; you are ranked publicly | Paid, same as SMART |
| `SMART` | Smart Help | MOMI detects doom scrolling and helps you leave | Paid, same as SHAME |
| `BET` | Bet against your discipline | You stake money on keeping your own limit | No base subscription; you pay when you break the limit |
| `FAMILY` | Guardian and kid | Parent manages a child. **Comes much later** | OPEN |
| `REFEREE` | Referee (a role, not a mode) | Watches and helps someone else | **Always free, never a paywall** |

### Combining modes
- `SOLO`, `TOGETHER`, `SHAME`, `SMART` can be on together. A person can pick several at sign-up or add them later.
- `SHAME` and `SMART` share one subscription.
- `BET` is exclusive: no referee, no other mode. Switching to it ends the other modes and their subscription. **Note:** the app cannot cancel a store subscription itself; it must send the user to the store's manage screen and confirm before switching.
- A referee can also become a user, and keeps a referee view.

## 3. Accounts and sign-up

- [ ] **ACC-1** Sign in by email (code or magic link). Needs the backend (section 9).
- [ ] **ACC-2** First question: "I'm here to be a referee" or "I'm here for me". Also offered on the login screen.
- [ ] **ACC-3** Ask every person their name, referees included, so messages are personal ("Hey Alex, James scrolled for 4 hours").
- [ ] **ACC-4** Separate, personalised onboarding for each mode.
- [ ] **ACC-5** One account, many roles. Switching between my view and referee view is one tab or toggle. No logging out.
- [ ] **ACC-6** Delete account and data from inside the app (required by both stores).

## 4. Referee experience

- [ ] **REF-1** Very short onboarding: name, email, accept invite. No usage permissions, no paywall.
- [ ] **REF-2** Same premium UI and avatars.
- [ ] **REF-3** Tabs: Home (the other person's stats), Notifications, Profile. Data shown is the other person's.
- [ ] **REF-4** Tapping a notification opens the referee view for that person, whatever view was last open.
- [ ] **REF-5** "Set up my own" entry in Profile; after that, keep an independent referee tab.
- [ ] **REF-6** Referees can view the Wall of Shame.
- [ ] **REF-7** The user can add, change, remove referees and have several.
- [ ] **REF-8** The user can leave the referee model, manage themselves, or switch to Together, at any time from Settings.
- [ ] **REF-9** The user still chooses whether blocking and pop-ups are on.

## 5. Smart Help (`SMART`)

Goal: tell healthy use from doom scrolling. This is **not** a time limit. Four hours on one long YouTube video is not doom scrolling.

- [ ] **SM-1** Signals: how often each app is opened, phone pickups, session length, scroll frequency and rhythm, time between swipes, taps, which apps are opened longest and most often, time of day, typing or watching versus endless swiping.
- [ ] **SM-2** A personal baseline learned per user; detect "out of control" relative to it.
- [ ] **SM-3** Android: AccessibilityService with a guided, step-by-step permission screen.
- [ ] **SM-4** Process on the device. Never collect message text, passwords or screen content; send only summary numbers.
- [ ] **SM-5** Check-in that names the person and time ("Hey Alex, you've been scrolling for 45 minutes"). Replies must feel human, not yes/no. Examples: "Yes, I really want to keep scrolling" · "I'm tired and just want videos, but I feel guilty" · "I need help. Give me 5 more minutes".
- [ ] **SM-6** Choose the help per person: nudge, friction, hard block, according to what has worked for them.
- [ ] **SM-7** No full-screen overlay (owner strongly dislikes it). See section 6.
- [ ] **SM-8** No referees are set up inside this mode. Community features stay available.
- [ ] **SM-9** Start with clear rules (for example: feed app + more than N swipes a minute + 30 minutes). Add learning only after real data exists.

**Store rules.** Google Play allows this use of accessibility only with an in-app prominent disclosure, affirmative consent and a Play Console declaration. MOMI must not set `isAccessibilityTool`. Actions must be fixed rules ("if X, do Y"); an AI deciding and acting on its own is prohibited. [Policy](https://support.google.com/googleplay/android-developer/answer/10964491?hl=en)

**iPhone gap [!].** iOS has no equivalent of AccessibilityService. An app cannot watch swipes or behaviour inside other apps. The closest option is Apple's Screen Time API (Family Controls, DeviceActivity, ManagedSettings): time thresholds, app shields and limited interaction with them. It needs a special entitlement from Apple. **OPEN:** accept a simpler iPhone version.

## 6. Leaving an app without full-screen overlays

**OPEN:** pick one. Applies to Smart Help and, later, referee blocking (the current overlay stays until then).

| Option | Idea | Note |
|---|---|---|
| A (suggested) | Small see-through bottom card; angry MOMI dances above the button, bottom right; app stays visible | Still uses the overlay permission |
| B | Heads-up notification with the reply choices | Lightest; easy to ignore |
| C | Floating MOMI bubble that grows angrier | Friendly; needs permission |
| D | Short delay or breathing pause before the app opens again | Good friction |
| E | "Get me out" button that goes to the home screen | Android accessibility only, on the user's tap |

- [ ] **FR-1** Prototype A and D on Android. [ ] **FR-2** Define the iPhone equivalent (system shield).

## 7. Wall of Shame (`SHAME`) and community

- [ ] **WS-1** Entering this mode requires a referee and joins the wall automatically.
- [ ] **WS-2** A Wall of Shame tab inside Community, visible to almost all users, referees included.
- [ ] **WS-3** Rankings: most time overall · getting worse fastest · worst per app (TikTok and others).
- [ ] **WS-4** Cards show avatar, XP, time wasted. Tapping opens that person's full stats.
- [ ] **WS-5** Headlines match how bad it was, loud and funny ("Can you believe Alex scrolled for 55 minutes?").
- [ ] **WS-6** Referees see their person's entry and can browse the rest.
- [ ] **WS-7** Stopped reporting: after about 3 days with no data from someone who was reporting, tell the referee they have most likely deleted the app. Also for Family.
- [ ] **WS-8** A wall post for that person, tone by history: kind if they had improved ("Alex left, but really improved"); harsh if not ("Alex's last record was 11 hours on TikTok, then deleted the app. What a loser.").

**Required safeguards (stores will reject without them):**
- [ ] **WS-S1** Clear opt-in that lists exactly what others will see, including the "left the app" post. Opt out at any time.
- [ ] **WS-S2** Display names and avatars by default, not real names or emails.
- [ ] **WS-S3** Report, block and moderation for user content.
- [ ] **WS-S4** Strong language as an opt-in setting, adults only, with an age rating to match. **No slurs, ever.**
- [ ] **WS-S5** Account deletion removes the person's entries. A phone can be off or offline, so say "stopped reporting", not "deleted", unless certain.

## 8. Leaderboards, XP, friends, challenges

Define the scoring before building. Not every board is visible to everyone.

- [ ] **LB-1** Scopes: friend groups, regional, country, worldwide, challenges.
- [ ] **LB-2** Rank on more than low screen time. Suggested: improvement against own baseline, reduction over time, streaks, limits kept, challenges won, XP.
- [ ] **LB-3** Challenges with start, end, rules and XP reward.
- [ ] **LB-4** Community chat.
- [ ] **LB-5** Anti-cheating: server-side checks, penalise missing data, watch for clock changes.
- [ ] **LB-6** Premium, professional design.

Suggested starting score (**OPEN**): 40% improvement against own 14-day baseline, 30% limit kept, 20% streak, 10% challenges.

## 9. Backend and data

- [ ] **BE-1** API server in front of MongoDB. **The app must never hold database credentials.**
- [ ] **BE-2** Secrets in environment variables, never in the repository.
- [ ] **BE-3** Collections: users, roles, links (referee, group, family), dailyStats, appStats, leaderboards, challenges, messages, reports, stakes, subscriptions, feedback.
- [ ] **BE-4** Daily sync per user and per app: minutes, opens, session lengths, limit, over or under.
- [ ] **BE-5** Real push notifications to referees (replaces the mail app).
- [ ] **BE-6** Silent-user job for WS-7.
- [ ] **BE-7** Encryption, consent records, export and deletion.

iPhone note: Apple's Screen Time framework does not hand raw per-app usage to the app for upload. Boards and referee reports on iPhone may only get "threshold reached" events. **Verify early**, because it affects sections 4, 7, 8 and 11.

## 10. Bet against your discipline (`BET`)

Words to show: "Do you really want to stop doom scrolling? Then bet against your behaviour. Prove you want it this badly."

Intended flow:
- [ ] **BET-1** Own onboarding; set the daily limit.
- [ ] **BET-2** Pick a daily stake from fixed amounts: $1, $5, $10, $20, $50, $100. Cap **OPEN** ($100 or $200).
- [ ] **BET-3** Confirm: "You will be charged this much each day you break your limit. Are you sure?"
- [ ] **BET-4** Confirm again with totals if every day is lost: per week and per month.
- [ ] **BET-5** Weekly billing: add up the lost days and round **down** to the nearest tier.
- [ ] **BET-6** Home and the whole app switch to a stake layout: today's stake, money kept, money lost. Same styling.
- [ ] **BET-7** No base subscription.

| Daily stake | All 7 days lost | About 30 days lost |
|---|---|---|
| $1 | $7 | $30 |
| $5 | $35 | $150 |
| $10 | $70 | $300 |
| $20 | $140 | $600 |
| $50 | $350 | $1,500 |
| $100 | $700 | $3,000 |
| $200 | $1,400 | $6,000 |

**[!] Do not build billing yet. The planned method will not work.**
- A store subscription has a fixed price that the user agrees to. The app cannot move a user to a different tier by itself each week; a change needs the user to confirm a purchase.
- Apple has no daily subscription (minimum 7 days).
- Charging a penalty through in-app purchase, or outside it, may break store payment or real-money rules, and may raise gambling or consumer-law questions that differ by country. This has **not** been confirmed either way.

Options to check with a lawyer and both stores:
1. Prepaid stake credits bought as a one-off purchase and used up on lost days.
2. Card or M-Pesa held by a payment provider outside the store (web sign-up), if rules allow.
3. No money: stake XP, streaks or a public pledge.

Also needed whichever is chosen: adults only, spending caps, cooling-off before raising a stake, pause or exit, disputes and refunds, proof of the breach, and what happens when tracking fails (never charge on missing data).

## 11. Guardian and kid (`FAMILY`, later)

- [ ] **FAM-1** Choosing Family offers two entries: **I'm the guardian** or **I'm the kid**.
- [ ] **FAM-2** Link by email invite (preferred over a long code). Either side can go first.
- [ ] **FAM-3** Guardian first: sign up, then either enter the email of a kid already set up, or set up the invite email the kid will use.
- [ ] **FAM-4** Kid first (parent doing it): sign up, then either enter the guardian's email to invite, or use an existing invite.
- [ ] **FAM-5** Guardian onboarding explains how it works and what they will see.
- [ ] **FAM-6** Guardian dashboard: time per app, most used, opens, session lengths, trends. Very detailed analytics.
- [ ] **FAM-7** Silence alert as in WS-7.
- [ ] **FAM-S1** The child can see they are monitored. Verifiable parental consent; follow COPPA, GDPR-K, Kenya's Data Protection Act and both stores' rules for children. Kids never appear on public boards.

## 12. Payments and ratings

- [ ] **PAY-1** RevenueCat for `SHAME` + `SMART`. Current prices: $4.99 monthly, $29.99 yearly, 7 days free. Referees never see a paywall.
- [ ] **PAY-2** Restore purchases and manage subscription.
- [ ] **RT-1** Ask for ratings with the official in-app review prompt on each store.
- [ ] **RT-2** Show store ratings in the app. Apple offers a public lookup; verify what Google Play allows before promising it.
- [ ] **RT-3** Sharing: share cards for streaks, ranks and results.
- [ ] **FB-1** Feedback as a chat, where the user sees what they sent and any replies.

## 13. Profile / menu and build order

- [ ] **NAV-1** Profile holds: modes on/off, referees, groups, family, switch view, subscription, feedback, privacy, delete account.

| Phase | Delivers | IDs |
|---|---|---|
| 0 | Decisions; legal and store checks for BET, SHAME, iPhone | section 14 |
| 1 | Backend, accounts, sync | BE, ACC |
| 2 | Referee experience and push | REF |
| 3 | Feedback, ratings, payments | FB, RT, PAY |
| 4 | Leaderboards, then Wall of Shame | LB, WS |
| 5 | Smart Help and new friction (Android, then iPhone version) | SM, FR |
| 6 | Bet, only if cleared | BET |
| 7 | Family | FAM |

Start the Apple Family Controls entitlement request in phase 0.

## 14. Open decisions for the owner

| # | Question | Suggestion |
|---|---|---|
| D1 | Are On my own and Together free or paid? | Free, to bring people in |
| D2 | Is a referee still optional in the other modes? | Yes; required only for Wall of Shame |
| D3 | Friction style (section 6) | A, plus D |
| D4 | Accept a simpler iPhone Smart Help? | Yes, there is no alternative |
| D5 | Bet money method | Settle with legal and stores first |
| D6 | Stake cap | Start at $50 |
| D7 | Scoring formula | Section 8 |
| D8 | Strong language on the wall | Opt-in, adults only |
| D9 | Final mode names | Smart Help, Wall of Shame, Bet on Me, Family |

## 15. Change log

| Date | IDs | Change | Tested |
|---|---|---|---|
| 2026-12-27 | all | First draft of this plan. No code changed | n/a |
| 2026-12-28 | UI fix | Years card: unit centred on number, tighter spacing. Home: title back to "Who’s stealing your time today", clouds and mist removed. Outline bell. Files: Flow.tsx, Screens.tsx, Header.tsx | Type check only; not run on a device |
| 2026-12-28 | AVATARS | 12 animated friends (deer, hippo, lion, bear, peacock, octopus, panda, monkey, polar bear, owl, fox, locked) from the owner's sheets, on Momi's rig and moods. Library: `src/components/avatars.ts`, use `<Momi mood="fox.happy">`. One drawing + rig per file in `friends/` (two copies: `public/`, Android assets), engine in `momi.html`. Edit profile has a Momi / Friends switch; `locked` is in the library but not pickable. Other screens unchanged | Type check, web preview, browser frame checks; not run on a device. Left: sharper source art, device performance check |
| 2026-12-28 | UI fix | Edit profile: Friends tab first and open by default, Momi is the 12th friend. Progress: the app chips filter the whole screen. Background circles removed. Left: match screenshots, referee screen | Not type checked, not run |
| 2026-12-28 | UI, REF | Progress and referee progress screens cloned from the owner's screenshot (`src/screens/Progress.tsx`); one-app view shows only that app; referee screen opens from Progress; new background (`Sky.tsx`). Referee screen shows this phone's data only. Owner chose MongoDB for the backend (not started) | Not type checked, not run |
| 2026-12-28 | UI, REF | Week and referee screens matched to the owner's screenshots: aligned gridlined chart, green trophy, last-week comparison, "Great progress", verified-style day badges, own calendar for past days, app list scrolls after 3, send button removed (old: "Send to my referee" email). Automatic sending is NOT built. Files: Progress.tsx, Art.tsx, Habits.tsx | Type check and web preview with sample data; not run on a device |
| 2026-12-29 | UI | Community and its leaderboard matched to the owner's screenshot (`src/screens/Community.tsx`); smaller app usage text on the referee screen. No member count, partner or rankings until the server exists. Profile not touched | Type check and web preview with sample data; not run on a device |

## Appendix: the owner's original brief, in their words

Dictated, so some words are garbled. One slur has been removed. If this appendix and the plan disagree, ask the owner.

> Additions to be made later. Feedback, which will be a chat. Well, you can send feedback by chat, so you can also be able to see feedbacks that you send. We need to wire in the rating that comes from Play Store, whatever app store. Their ratings and everything, and that one needs to be wired in. And when they usually share things, that is whatever, you know that things to be done later. The community tab, we need to configure it with the MongoDB access, the database access. It's gonna need also the community chat is also going to need the leadership boards. I think we are going to define first of all how the leaderships are going to work, because I want it to be premium, right? I want it to be state of the art. I want it to be professional the way that other applications would actually professionally do it. Whether it's regional, whether it's because some people, because we are going to do a lot. We are going to have friend groups. We are going to have challenges. We are going to have the regional country leaderboards, and then the worldwide leaderboards, etc., XP challenges, everything. And remember also these things, it's not about really who was less hours on their phone. That could be one, who was less hours on their phone, but we have so many other things to rank people from, because there are people who have the average, like they have started spending less based on others. Their performance is getting better over time than they was. You see, there are many things to actually range users from. And keep in mind that we are going to have something else different. And most of these things, like the leaderboards, etc., they are not things that are going to be visible to all users for specific reasons. These ones you'll understand down below later. This is because, for example, we are later going to have very many features of this app. This is a basic one that we currently have, okay? And this one is where you set up a referee, or you just want to be alone to know how you're scrolling, etc., and all those other things. And this is the one with the referee and all that, right? The user can decide to unblock or block and the pop-ups if they want to. However, now we are going to have another feature, which is for later, which is smart doom scroll control based on touch haptics. I think that one is now going to need the accessibility permission for Android. I don't know how you're going to do it for Apple. You'll have to figure it out, because every feature that we have on Android still needs to work on iPhone. Where it is, let's say I'm scrolling on my phone, my behavior, and this is my entire behavior of the way I do things. This is no longer about maximum limits for opening an app. This has nothing to do with that. This is more like I'm scrolling. It needs to understand my behavior, how often I open this specific app, or how often I am opening these apps, how I am scrolling, like what am I actually doing here, am I doing anything important? Like, it needs to get a lot of accessibility information of what I'm actually doing for it to understand, am I healthy scrolling, or am I actually doom scrolling? Because assume I'm watching a long video on YouTube. Even if I stay there for 4 hours, I'm not doom scrolling. It needs to understand my doom scrolling and understand specific behavior, learn a person to help them avoid doom scrolling, right? And that is when I'm scrolling. Let's say I'm on TikTok and I scroll, I watch videos, just the normal behavior. But you can feel that this user has run out of control. Like, this person must be fucking doom scrolling. Now, it doesn't need to show this overlay, right? Even currently, the overlay that we have, I'm not a fan of overlay. We are going to work around that later. The idea is, instead of that overlay, we just create a certain friction around that lets the user, take another way to enable users to leave the app. Not overlays. No, we need another way to enable users to leave the applications instead of overlays. We will first of all have to define what that is gonna be, and on top of that, now assume another user is scrolling and you tell them whatever they have hit. Let's say, hey Alex, looks like you've been scrolling for the last 45 minutes. Are you really sure you wanted to keep scrolling Instagram or whatever? And then the user can click on, yes, I really want to fucking scroll. The other one is like, yeah man, I'm really tired, I just want to watch videos, but I also feel very anxious, like I feel the guilty. I think I've been scrolling for too long and everything, whatever. Not really yes or no answers, but something that the user can actually feel like they can resonate with, Yes, I really need some help, give me 5 minutes or whatever, those kind of things. Then we could find a way now to get the user out of the app without, showing a full screen overlay. Maybe without the overlay, if we could show a transparent overlay and the button at the bottom with the avatar somewhere on the right hand bottom on top of the button dancing. Angry, of course, the angry one, pulsating somewhere around there. I don't know, not really pulsating, whatever. I'm just trying to remove the friction of overlays. I fucking hate overlays themselves. Now, the other thing that you need to keep in mind is that the current feature that we have is for, I want to remember this now. Whatever the users see now, check for this one, for example, if I am just the referee that is helping someone else avoid doom scrolling, and I have the app installed. If I selected to enter as a referee from the beginning on the top, remember from the login, the user needs to be able to, if I'm just a referee and I just want to enter with my email because I'm just a referee, it needs to be able, whether the user wants to log in as a user or they want to enter as a normal user or they are just being invited as a referee. My onboarding process is very different because it should be very simple. It's just me entering with my email and whatever, and on the homepage it should be the same premium UI, of course, and everything, the avatars and everything, but it should be more just like me getting notifications, and should just have the notifications and the home stats, just the stats, the profile with the stats, maybe the home with the stats and still the stats and the profile, maybe the app should still be there, but the information that I'm getting should be from the other user, so I don't need to be asked for permissions, I don't need to be asked for this and that, However, there should be maybe on the profile or somewhere a place where the user can actually now, log in if they want to also set up their own, where they can now just enter as a normal user too, but they still get that space, an independent tab that enables them to change the layout back to view as a referee, so that they can see the other person what they are doing. Or maybe now, I don't know, you'll figure it out. But still, when I get a notification from, let's say, the person I am managing and helping them, when I click on that notification, it should open up the app as a referee person, But now, logging in, logging out as a referee as a user, now that's a lot of friction. It just needs to be simplicity, like no friction in between the user or a referee, even if it's just a single tab or something. And that is one, right? But still, now remember, for someone who entered the app, they still needs ways to remove a referee, change a referee, remove a referee, add maybe more referees, maybe they want to change at all. They just want to manage themselves. Someone else wants to maybe now do the team version instead. They don't want another referee from outside. All those settings needs to be there, changeable, editable. Now this one is mostly based on the where you want to be held by someone else because you don't want the shame, right? That is one option for an application. However, we still have the other one, which is a smart help, where the app itself helps you avoid doom scrolling, right? And now during onboarding, the same way that now at the beginning, just at the beginning, where before even we ask users for questions and whatnot, except as a referee, you still need to know their name so that when a notification comes, we can now re-edit it for these referees so that the referee can get a personalized message where it's more like, hey Alex, James on the other side scrolled for 4 hours, you know. So there are still some few questions for a referee and everything else. But now, still, now whether the user, let's assume now the user is entered in as a normal user. They wanted to sign up or sign up mostly as a normal user. We still need to personalize the experience because there are so many ways that this app is going to have so many features. One is a smart help where, so it could be a card where the smart help is more like we help you using smart, what is it called? Smart touch or whatever you're gonna call it, smart hair analysis or whatever, to help you avoid doom scrolling. When we, or when the app, or when Momi, M-O-I, the app name, the avatar, when Momi discovers that you're actually, or detects that you might be entering the doom scrolling, whatever, what's it called? Wormhole. It's not a wormhole, rat hole, whatever it's called. Will help you avoid that. All right, that is one. 2, it's more of I need help by a referee, like I want some shame. That is it's a wall of shame. Number 2 is a wall of shame, all right? And the wall of shame doesn't just go to referees, as we had before. Now, the wall of shame is where you have to add a referee, all right? If you prefer a wall of shame, you have to add a referee. And when you add a wall of shame, when you enter as a wall of shame, because you need now, that is this normal sign up that we have, the one that is asking for referees and everything else, right? The wall of shame, that is the one now on the community side. We are going to have a wall of shame, and the wall of shame is going to be visible to almost all users regardless. I think even all referees. The only difference is now when you enter as in the wall of shame, that is where you need a referee by default, right? And you automatically enter the wall of shame itself. And the wall of shame is now on the community side. We have a tab specifically for wall of shame on the community tab, and that is where we rank users based on their how bad they are performing, ranked by who wasted most time on in general, who spend most time on their phone, right? We have other ones where it's more like who are actually dropping down, like who are starting to behave badly, right? And then we have for specific apps, for example, who was worst on TikTok, who was worst here, etc., you know, all those different rankings on the wall of shame. And it doesn't sound well. It should be the text that is showing there should match how bad the user was. Something like, holy fucking Christ Jesus, can you believe that Alex scrolled for 55 minutes? Of course, now, for each and every specific user ranked, it's just the icon, the XP or whatever, and the time they wasted, etc. on their cards, etc. in the leaderboard and everything. But then now, if you click on them, you can actually see how bad their entire stats. You can actually see how bad they are actually scrolling, you know. That is a wall of shame. And now the referee gets the same thing. That is now for the referee, the same things. But now for the referee, they get just for you. But still the referee can view the wall of shame and see other people still. Now, that is one. The other one is the AI assistance, which is now where we use our smart assistant and everything else that I explained above to help people avoid doom scrolling.   And as we said, now for the referee side, we are still showing the overlay. We said that we are going to find another way to help users without necessarily showing overlays, but make sure they still don't open the apps, Just find another way, or we just create a certain friction for some time. Although we need to learn also user behavior, whether it's how they open this, how many times do they open their app, their phone, how many times do they keep clicking, which are the top apps that they open for long, which ones do they open many times, etc. This is for across the entire app. It's going to help us build a behavior for the user, which is now information we can actually be able to determine how to actually help them, or the best way to actually help them, whether it's an overlay, whether it's a hard block, or whether it's now whatever we are discussing currently. Now for the smart assistants, this one for smart assistants, well, still most things like the community and everything else is still be accessible for them. For smart assistants, they don't get to set up these referees. Remember, now for every user, the onboarding process will be way very different. Because now for the smart assistant, even the permissions for people in smart assistant, they'll be asking many more permissions, like the accessibility on Android, which is gonna be a very well guided, which is gonna be now, it needs to be well guided for the user to be able to know exactly what they need to do, that is one. That's the second one. Now the third one is where it gets interesting, right? For the first user, referees. When someone is entering as a referee, they are not being asked, they don't get any paywall. That is one. Referees don't get any paywall. However, these first two options, whether they want to enter the referee side, or they want to enter as the other one, what are we calling it? the smart assistants, they get the same, they get to pay the same amount. I don't know, what have you set currently? Is it $6.29? Whatever it is, that is what they get to pay. However, Rima, tell me exactly how much it is. That is what their subscription, that is how it's going to be, right? However, now for this third option, it's going to be very different. It is bet against your discipline. It is not really betting, but it is like betting, but it's not betting, it's not gambling, right? The idea for this second one is very interesting. It is more like, do you really want to stop doom scrolling? Then bet against your behavior. Proof that you really want it this bad. And this should be the words being shown, because that is the idea of it. And now for this other one, the subscription for it is going to be 2 tiers, right? And that is $4.99. I think $4.99 is okay per month. And the other one, this is only going to be monthly, right? This one for bet against is not going to have a, no, actually it should be weekly. For this one it will be weekly, not monthly. For bet against your behavior, it will be weekly. Because I don't think Revenue Cut or whatever, they usually have a daily subscription. I think it's only weekly. However, if Revenue Cut, Apple Store, they have a daily subscription, then you can use that instead, which is gonna be way lower. I think it's gonna be some, which is whatever $5 is divided by 30. 0.whatever dollars in dollars, for example. That will be the price, fixed pricing. Now, the idea of this one, bet against your behavior, is you set your limit, right? The maximum time you actually want to spend scrolling, whatever, and everything else, right? After you have set that, you set the dollar amount that you could, because now this is per day. In 24 hours, you don't want to go past how much, right? And the idea for this one is the user selects the dollar amount they are willing to bet against themselves, right? And now, after they are selected, let's say, they still get now their onboarding procedure, which is mostly like the other users, I guess. The only difference is now, for whatever they're willing to bet against, now you're not telling them subscription necessarily, it's how much you're willing to bet against yourself. If you have the monthly one, I mean the daily one, that is it. However, if it's weekly, I think weekly is allowed on most places, then that one is going to be more like, let's say, how much are you willing to bet against yourself every day if you don't hit if you pass your limits, right? And the idea is, if you lose, you lose the money, right? Let's say now we are going to have a daily. Let's say it's the weekly one. Let's go, or let's just assume it's the day. Of course, we'll do the math of $4.99. No, $4.99 should be, no, actually, I think for this one, let it not have a basic subscription at all. It will be free. No subscription, because now the subscription will be this other one, okay? But we are the ones who do the math to determine the subscription. And the idea for this one is, let's say now a user has to select. They could select $1 per day, $5 per day, $10 per day, $20 per day, $50 per day, $100 per day, up to what? I think $100 or $200. We should have a cap. Of course, we should have a maximum for it. That is per day. If you pass your limit, the user now has to, but we're gonna have those fixed amounts. That one will make our subscription setups easier, right? Damn, I wish you could have a daily one. That would be really good. So now the idea is, now we do the math. Let's say now, of course, you tell them again so that they can actually be aware with the same onboarding procedures that we have. You'll be charged this amount per day if you don't hit, if you break your limit, doom scrolling limit that you set for yourself. Are you really sure? They say yes. Of course, they must click on yes, I am sure, for them to continue, right? Then you do the math again and you tell them this comes down to this amount per week if you lose on all days, or this comes to this amount per month if you lose, if you don't hit your goals for the entire month. And they say yes, I know, or yes, I agree. They continue, right? Now this is where it needs to work differently, because we are still going to set it up as a subscription. The only difference is, of course, we must find ways where now we are going to have very many subscription tiers, right? That is, for us now, we are going to set that up on the revenue cut and whatever, several subscription tiers. Because now, if the user, let's say it's a weekly one, and we are not going to be charging them the exact dollar amount, it will be lower than it will be rounded down to the nearest. So assuming that they hit their limit for 3 times in a week, we round down to the nearest subscription that we have, and we charge them that instead. But now it will be a subscription. The only difference is it will not always be active. It will be changing. Every single month they get a new subscription tiers, different subscription tier, etc. Now that's the second one, which is bet against you, whatever, which means the home page, the entire application will need now to adapt and have a different UI styling. I mean, the styling is still the same, just the layout and things that have been shown there will now have to match the idea of you are betting against yourself. So the information there will not be much about the nonsense that we have. I mean, most of the things that we currently have on the current application will be more related to the betting and everything, the money you lost, etc. Then now we are going to have, it is the fourth feature. This one will come way later. Now this one is for parents that want to manage their kids. And this specific feature will be for let's say I have a kid and I just did what? Oh, keeps this one in record too. If it is using the parental guidance feature or it is using the referee one. The referee, the wall of shame, of course the referee is inside the wall of shame, so the wall of shame and this parental guidance, when the app is deleted, at least let's say it goes for around 3 days without us getting any stats from that user that we actually had before, because we are going to have Mongo, of course. If the referee on the other side goes 3 days without that app getting, the referee side, without getting any stats from the person it was managing, of course now the referee needs to be told, hey, this person, we most likely think they actually deleted the application. Yes, they left. But now on the wall of shame, it will say something very different. On the report side on wall of shame, hey my good people, can you believe it? Alex was so bad. Especially although it will depend with their behavior. If someone improved and they became well and they still left the app, of course the message doesn't need to be harsh on them. It's more like, hey, Alex actually left the chat, but it was really good. He's really improved on his screen time. But then we have other users that they left because they fucked up everything. So the message should actually mean, hey, can you believe Alex last recorded time was 11 hours on TikTok, and that [slur removed] still went ahead and deleted this fucking app? What a loser. You know, it's a wall of shame. That's the idea behind it. Anyway, on the parental side, the idea for the parental side is you can manage your kid, see the time they spend on the application, see the apps that they open most, how many times they do it, things like that. The idea is now giving, but this one will be more analytical, because now we really need to get very many data points. Number of times they open the app, the session lengths, how much they open, you know, every single information you can think of in general for each and every single app, etc. And this now is information now rendered for the parental side. Now remember, this one is a little bit different, because now when you are creating the sign up for this one, after you enter with the parental guidance, if the user clicks on parental guidance, they get the 2 tabs where it is you are entering now as the kid, or you are entering as the guardian, right? And now if you are entering as a guardian, you can decide to enter first of all as a kid, and then you know, sign up as a kid, then invite yourself using the specific email or a code. You could give them 2 things, just a specific randomly, the H2, what is it called, the very long string. No, that one will be a little bit tricky. I think email is the easiest one. You enter the email that you are now going to use to log in as a guardian, etc. And now the other onboarding for the kid, of course, is a parent doing it still. And now, but you can decide to click on join as a parent first. Then you get your onboarding and whatever, the guide of how actually the app is going to work and what you're going to get, etc. Then at the end, since you're the guardian, you still need to enter the email of the kid. Now, if you are entering as a guardian first, you can get 2 options, which is enter with the invite email that you can enter with, or set up the kid's invite email that you're going to use when you set up the kid. You can either choose those 2 options. And the same way on the kid. When you're setting up as a kid, you can either just enter directly and enter the email that you're going to invite the guardian with, or since you already have the email, or if you entered as a guardian first, then on the other phone here, you can choose either of 2 to enter the email of the kid that you already set up, or enter the email of the guardian that you're later going to invite, you know. So yeah, now this is going to be the application. However, now on the profile side, is it a profile or menu side, we are going to have so many things, because for some of these, some of them are related, like for help me use AI to, the AI is the smart analysis, or the user can change between some of these, the smart analysis, the wall of shame, which was the other one? Wall of shame, smart analysis, and the guardian, I guess. No, the guardian is the wall of shame. I forget which one it was. The user, sometimes after the user have already selected one and they entered, or even during onboarding, they can still select at least 3 of them. All right, like the ones that are connected to each other, they can still select to sign up, like, you know, use all the features, you know. The user can select features that they want. Now, these are the main features of what the app is. The user can still enter with many features and create also, except some of them which need a very specific, like the bet against yourself. That one you can only enter as bet against yourself. I don't even think that one allows referees or anything, etc. And still, remember, this is the one where I compete against a friend I invited, a competition against us too. So we can actually be competing, and that helps us. I think that is somewhere on the, which one was that? It's not the wall of shame. So that means we have another one at the top, right? Which is more of just where you just enter as, damn, it's getting so complicated, figure it out. Because it's where I have a friend, or my brother, or you, or whatever, you just want to compete between the 2 of you to help each other stay in check. Is that the referee model? I don't know. No, referee model, you don't get to compete. That is it the team? I forget. It's getting complicated. Anyway, there's all that, but some of them can work hand in hand. Because if I entered, there's a wall of shame. A wall of shame has a subscription. So if later from the menu or the settings or the profile, I later decide to change to use the AI feature. No, AI feature and wall of shame can work all in together, because the subscription is the same. But if from any of those 2, or I'm using the 2 and I decide to change to bet against myself, of course, that automatically deactivates the subscription, because now I have to set up a new user experience and everything, you know, because now I'm using something else totally different here. So now what we are going to do is, I guess, first of all, we need to write down the full, after the chat, because here things we haven't agreed on yet, after the conversation of what you think about this, how we actually going to approach it, we are gonna need to create, I think first of all we should just create it, then we discuss it, then we can edit it. It's going to be a file that the other AI agents that are going to write the code later can actually read, understand. It's gonna be detailed, long document, long. This is a real document. It's like a developer's document, which is going to explain what stays ahead of us and what steps need to be taken, like the breakdown of everything that will be built and how it's going to be connected to what and etc. Right? As detailed as possible, without jumping any single word I said. They all need to be in the document, because now later, then it needs to explain that later, when any AI edits or changes something, it needs to explain it and tick what has been done, what has not been done, what has been changed, updated, etc. All right. Yeah, so let's go ahead and do that, and this is going to be part of the code.
