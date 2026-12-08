import { initializeApp, getApps, type FirebaseOptions } from "firebase/app";

/**
 * Every value here is Firebase's public web config — safe to ship in the
 * client bundle (it's not a secret, same as any site's analytics id). The
 * real secret (the Admin SDK service account) only ever lives server-side,
 * in src/lib/firebase/admin.ts.
 */
const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

export function isFirebasePushConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.messagingSenderId && firebaseConfig.appId && VAPID_KEY);
}

/** Lazily initialized — never touched at all if Firebase isn't configured. */
export function getFirebaseApp() {
  if (!isFirebasePushConfigured()) return null;
  return getApps()[0] ?? initializeApp(firebaseConfig);
}
