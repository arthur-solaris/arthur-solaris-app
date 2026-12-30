import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from './firebase-config.json';

export const PRINCIPAL_EMAIL = 'arthur@arthur-solaris.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export function isPrincipalUser(user) {
  return Boolean(
    user &&
      user.emailVerified &&
      typeof user.email === 'string' &&
      user.email.toLowerCase() === PRINCIPAL_EMAIL
  );
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutUser() {
  await signOut(auth);
}

export function sanitizeProfilesForCloud(profiles) {
  const list = Array.isArray(profiles) ? profiles.slice(0, 30) : [];
  let json = JSON.stringify(list);
  // Respect 60,000-char Firestore rule bound cleanly
  let trimmed = list;
  while (json.length > 59000 && trimmed.length > 1) {
    trimmed = trimmed.slice(0, -1);
    json = JSON.stringify(trimmed);
  }
  return {
    profilesJson: json.length >= 2 && json.length <= 60000 ? json : '[]',
    profileCount: trimmed.length,
  };
}

export function parseProfilesFromCloud(profilesJson) {
  if (typeof profilesJson !== 'string') return null;
  try {
    const parsed = JSON.parse(profilesJson);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, 30);
    }
  } catch {}
  return null;
}

export {
  onAuthStateChanged,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
};
