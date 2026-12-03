# Melody Magic AI Academy

## Firebase setup (one-time)
1. In Firebase Console, open **Authentication → Get started → Sign-in method** and enable **Email/Password**.
2. Open **Firestore Database → Create database**. Choose production mode and a region close to your students (for example asia-south1 if available).
3. Open Firestore **Rules**, paste the contents of `firestore.rules`, and Publish.
4. Open **Authentication → Settings → Authorized domains** and confirm your GitHub Pages domain is listed (for example `akbusinessenterprisess-svg.github.io`).

## Student accounts
Open `account.html` to create an email/password account or sign in. Student Hub can then sync progress to that student's private Firestore document. The Firebase web configuration in `firebase.js` is intended for browser use; never add service-account credentials or private API secrets to this repository.

## Important
The AI Teacher uses Firebase AI Logic with Gemini 3.8 Flash for text lessons and Gemini Live API (`gemini-3.1-flash-live-preview`) for real-time, bidirectional voice conversation. Live API is a Preview feature and requires microphone permission, a supported browser, Firebase App Check and the Gemini Developer API. The on-screen CSS avatar is an illustration; it is not a real human video avatar. GitHub Pages serves the front end; Firebase supplies AI access, authentication and student progress storage.

## Current public website features
- Public home page, starter course pages, Music Classroom, Practice Studio and AI Music Lab.
- Student email/password and Google accounts use Firebase Authentication. A 3-day demo record starts on first successful sign-in; subscription records are read-only to students.
- Student progress cloud sync uses Firestore collection `studentProgress`; the included `firestore.rules` restricts each student to their own UID document.
- Instrument Lab is an interactive browser prototype for keyboard notes and guitar chord/string practice.
- Privacy, Terms, Payments & Refunds, and Contact pages are linked from the home page.

## Commercial launch status (important)
This repository is a learning-site prototype, not yet a complete paid academy. There is no payment gateway or paid-enrolment entitlement flow. Do not collect course payments through this site until a payment provider, server-side payment verification, refund process, and protected course access have been implemented and tested.

The AI Teacher now includes a Gemini Live audio path and a browser speech-recognition fallback. Firebase's Live API SDK integration is Preview, and a connection can be limited to about 10 minutes; audio-only session context is limited to about 15 minutes. The CSS avatar does not yet lip-sync to the generated Live audio. Do not advertise a fully working real-time human video instructor or automatic performance grading until those features have been implemented and tested end to end.

## Before accepting commercial students
1. Move the commercial deployment from GitHub Pages to a host whose terms allow commercial business use (for example Firebase Hosting or another suitable provider); retain GitHub as source control.
2. In Firebase Console, enable only the required Authentication providers, configure authorized domains, review Firestore rules, enable App Check for supported products, and configure quotas / budget alerts.
3. Test sign-up, login, logout, account recovery, progress read/write and cross-account isolation using two separate student accounts.
4. Add payment checkout only with server-side signature verification and server-controlled course entitlements. Never trust a browser-only “payment successful” flag.
5. Review the privacy, terms and refund pages against the actual data collection, AI providers, retention, support process and Indian legal requirements.
6. Test current Chrome, Edge, Firefox and mobile browsers, keyboard navigation, contrast, responsive layout and accessibility.
7. Add backups, monitoring, an incident contact process and a tested way to disable a broken feature.

The legal pages in this repository are starter notices and should be reviewed before commercial sales. No service-account key, private API secret or payment secret belongs in this public repository.
