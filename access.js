import {db,doc,getDoc,setDoc,serverTimestamp} from './firebase.js';
export const DEMO_DURATION_MS = 3 * 24 * 60 * 60 * 1000;
export async function ensureTrialStarted(user) {
  if (!user?.uid) throw new Error('Please sign in first.');
  const ref = doc(db, 'userTrials', user.uid);
  let snap = await getDoc(ref);
  if (!snap.exists()) {
    try { await setDoc(ref, { startedAt: serverTimestamp() }); }
    catch (error) { snap = await getDoc(ref); if (!snap.exists()) throw error; }
    snap = await getDoc(ref);
  }
  const startedAt = snap.data()?.startedAt?.toMillis?.();
  if (!startedAt) throw new Error('Your demo start time is not available. Please refresh or contact support.');
  return startedAt;
}
export async function getStudentAccess(user) {
  const startedAt = await ensureTrialStarted(user);
  const subSnap = await getDoc(doc(db, 'subscriptions', user.uid));
  const sub = subSnap.exists() ? subSnap.data() : {};
  const expiresAt = sub.expiresAt?.toMillis?.() || 0;
  const paidActive = sub.status === 'active' && expiresAt > Date.now();
  const trialExpiresAt = startedAt + DEMO_DURATION_MS;
  const trialActive = Date.now() < trialExpiresAt;
  return {allowed: paidActive || trialActive, paidActive, trialActive: !paidActive && trialActive, startedAt,
    expiresAt: paidActive ? expiresAt : trialExpiresAt,
    remainingMs: Math.max(0, (paidActive ? expiresAt : trialExpiresAt) - Date.now()),
    plan: paidActive ? (sub.plan || 'Paid subscription') : '3-day free demo'};
}