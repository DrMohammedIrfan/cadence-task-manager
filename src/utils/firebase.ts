import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import type { PersistedState } from '../types';
import { DEFAULT_SETTINGS } from './storage';

const firebaseConfig = {
  apiKey: 'AIzaSyCLPJzsPq177fadL8ZN5s_KJ2TcT0LBx7I',
  authDomain: 'cadence-tasks-irfan.firebaseapp.com',
  projectId: 'cadence-tasks-irfan',
  storageBucket: 'cadence-tasks-irfan.firebasestorage.app',
  messagingSenderId: '529219557862',
  appId: '1:529219557862:web:b72ce31015e9aa77ab9e27',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

let db: Firestore;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch {
  db = getFirestore(app);
}
export { db };

const DEVICE_ID_KEY = 'cadence_device_id_v1';

export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return 'dev-unknown';
  }
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpWithEmail(email: string, password: string): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutCloud(): Promise<void> {
  await signOut(auth);
}

export interface RemoteWorkspaceDoc extends PersistedState {
  updatedAt: number;
  deviceId: string;
}

export function subscribeWorkspace(
  uid: string,
  onRemoteState: (remote: RemoteWorkspaceDoc | null) => void,
  onError?: (err: Error) => void
): () => void {
  const ref = doc(db, 'users', uid, 'workspace', 'state');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onRemoteState(null);
        return;
      }
      const data = snap.data() as Partial<RemoteWorkspaceDoc>;
      const normalized: RemoteWorkspaceDoc = {
        version: 1,
        tasks: Array.isArray(data.tasks) ? data.tasks : [],
        projects: Array.isArray(data.projects) ? data.projects : [],
        sessions: Array.isArray(data.sessions) ? data.sessions : [],
        habits: Array.isArray(data.habits) ? data.habits : [],
        templates: Array.isArray(data.templates) ? data.templates : [],
        calendarEvents: Array.isArray(data.calendarEvents) ? data.calendarEvents : [],
        settings: {
          ...DEFAULT_SETTINGS,
          ...(data.settings ?? {}),
          googleSync: {
            ...DEFAULT_SETTINGS.googleSync,
            ...(data.settings?.googleSync ?? {}),
          },
        },
        updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
        deviceId: typeof data.deviceId === 'string' ? data.deviceId : 'remote',
      };
      onRemoteState(normalized);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function pushWorkspace(uid: string, state: PersistedState): Promise<void> {
  const ref = doc(db, 'users', uid, 'workspace', 'state');
  // Strip undefined properties cleanly for Firestore
  const cleanState = JSON.parse(JSON.stringify(state)) as PersistedState;
  const payload: RemoteWorkspaceDoc = {
    version: 1,
    tasks: cleanState.tasks,
    projects: cleanState.projects,
    sessions: cleanState.sessions,
    habits: cleanState.habits,
    templates: cleanState.templates,
    calendarEvents: cleanState.calendarEvents,
    settings: cleanState.settings,
    updatedAt: Date.now(),
    deviceId: getDeviceId(),
  };
  await setDoc(ref, payload);
}
