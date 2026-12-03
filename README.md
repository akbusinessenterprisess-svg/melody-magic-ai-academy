# Melody Magic AI Academy

## Firebase setup (one-time)
1. In Firebase Console, open **Authentication → Get started → Sign-in method** and enable **Email/Password**.
2. Open **Firestore Database → Create database**. Choose production mode and a region close to your students (for example asia-south1 if available).
3. Open Firestore **Rules**, paste the contents of `firestore.rules`, and Publish.
4. Open **Authentication → Settings → Authorized domains** and confirm your GitHub Pages domain is listed (for example `akbusinessenterprisess-svg.github.io`).

## Student accounts
Open `account.html` to create an email/password account or sign in. Student Hub can then sync progress to that student's private Firestore document. The Firebase web configuration in `firebase.js` is intended for browser use; never add service-account credentials or private API secrets to this repository.

## Important
The AI Teacher frontend currently uses Firebase AI Logic with `gemini-3.5-flash-lite` for text chat and `gemini-3.1-flash-live-preview` for experimental real-time voice. The separate Cloudflare Worker sample is not wired into the live teacher page. Live API is a Preview feature and requires microphone permission, a supported browser, Firebase App Check and the Gemini Developer API. The on-screen CSS avatar is an illustration; it is not a real human video avatar. Firebase Hosting serves the current academy domain; the GitHub Pages deployment is retained as a secondary deployment. Firebase supplies authentication and Firestore; AI availability depends on App Check and Google AI project configuration.

## Current public website features
- Public home page, starter course pages, Music Classroom, Practice Studio and AI Music Lab.
- Student email/password and Google accounts use Firebase Authentication. A 3-day demo record starts on first successful sign-in; subscription records are read-only to students.
- Student progress cloud sync uses Firestore collection `studentProgress`; the included `firestore.rules` restricts each student to their own UID document.
- Instrument Lab is an interactive browser prototype for keyboard notes and guitar chord/string practice.
- Privacy, Terms, Payments & Refunds, and Contact pages are linked from the home page.

## Commercial launch status (important)
This is still a prototype for commercial access. The 3-day demo starts on first successful sign-in. Student learning pages use a shared browser access check and Firestore subscription records that students cannot edit. Manual plan enquiries are linked to WhatsApp; there is not yet a payment gateway or automatic payment verification. Static HTML lesson files are not strong content protection because a technically skilled visitor can bypass a browser-only gate. Before commercial launch, serve paid lesson content through a trusted backend and implement payment verification plus admin activation.

The AI Teacher uses Firebase AI Logic and Gemini Live preview features. Availability, quotas and billing depend on the Firebase and Google AI project settings. The teacher can speak and provide synthetic note references; do not advertise generated human singing or automatic performance grading unless separately implemented and tested.

## Before accepting commercial students
1. Move the commercial deployment from GitHub Pages to a host whose terms allow commercial business use (for example Firebase Hosting or another suitable provider); retain GitHub as source control.
2. In Firebase Console, enable only the required Authentication providers, configure authorized domains, review Firestore rules, enable App Check for supported products, and configure quotas / budget alerts.
3. Test sign-up, login, logout, account recovery, progress read/write and cross-account isolation using two separate student accounts.
4. Add payment checkout only with server-side signature verification and server-controlled course entitlements. Never trust a browser-only “payment successful” flag.
5. Review the privacy, terms and refund pages against the actual data collection, AI providers, retention, support process and Indian legal requirements.
6. Test current Chrome, Edge, Firefox and mobile browsers, keyboard navigation, contrast, responsive layout and accessibility.
7. Add backups, monitoring, an incident contact process and a tested way to disable a broken feature.

The legal pages in this repository are starter notices and should be reviewed before commercial sales. No service-account key, private API secret or payment secret belongs in this public repository.
