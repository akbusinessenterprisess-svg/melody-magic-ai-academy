# Melody Magic AI Academy

## Firebase setup (one-time)
1. In Firebase Console, open **Authentication → Get started → Sign-in method** and enable **Email/Password**.
2. Open **Firestore Database → Create database**. Choose production mode and a region close to your students (for example asia-south1 if available).
3. Open Firestore **Rules**, paste the contents of `firestore.rules`, and Publish.
4. Open **Authentication → Settings → Authorized domains** and confirm your GitHub Pages domain is listed (for example `akbusinessenterprisess-svg.github.io`).

## Student accounts
Open `account.html` to create an email/password account or sign in. Student Hub can then sync progress to that student's private Firestore document. The Firebase web configuration in `firebase.js` is intended for browser use; never add service-account credentials or private API secrets to this repository.

## Important
The current teacher voice is browser text-to-speech, not a live human video teacher or a generative AI tutor. GitHub Pages serves the front end; Firebase supplies authentication and student progress storage.