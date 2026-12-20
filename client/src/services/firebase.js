import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword as fbSignIn,
  createUserWithEmailAndPassword as fbCreateUser,
  signOut as fbSignOut,
  sendPasswordResetEmail as fbResetPassword,
  updateProfile as fbUpdateProfile,
  updatePassword as fbUpdatePassword,
  onAuthStateChanged as fbOnAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection as fbCollection,
  doc as fbDoc,
  getDoc as fbGetDoc,
  getDocs as fbGetDocs,
  setDoc as fbSetDoc,
  addDoc as fbAddDoc,
  updateDoc as fbUpdateDoc,
  deleteDoc as fbDeleteDoc,
  query as fbQuery,
  where as fbWhere,
  onSnapshot as fbOnSnapshot,
  Timestamp
} from 'firebase/firestore';

// Environment variables for Firebase (set in client/.env)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

// Collections strictly scoped by authenticated userId
export const USER_SCOPED_COLLECTIONS = new Set([
  'attendance',
  'assignments',
  'studySessions',
  'exams',
  'notifications',
  'revisionPlans',
  'reports',
  'chatHistory'
]);

// Check if valid Firebase configuration is provided
export const isRealFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.apiKey.length > 10 &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.includes('YOUR_')
);

let app = null;
let auth = null;
let db = null;

if (isRealFirebaseConfigured) {
  try {
    app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    console.log('Initialized live Firebase connection with project:', firebaseConfig.projectId);
  } catch (err) {
    console.error('Firebase init error:', err);
  }
} else {
  console.warn(
    'Firebase credentials are not configured in client/.env. Running with UID-isolated local storage fallback. Configure VITE_FIREBASE_* keys to connect Cloud Firestore.'
  );
}

export const getStorageMode = () =>
  isRealFirebaseConfigured && db && auth ? 'firebase' : 'local-uid-isolated';

// --------------------------------------------------------------------------
// UID-ISOLATED LOCAL DEVELOPMENT FALLBACK ADAPTER
// Used ONLY when Firebase .env keys are absent.
// Each authenticated student gets their own isolated bucket keyed by UID
// (`smart_student_account::<uid>`). Cross-user access is strictly denied.
// --------------------------------------------------------------------------

const LEGACY_SHARED_KEY = 'smart_student_firestore_db';
const ACCOUNT_BUCKET_PREFIX = 'smart_student_account::';

// Salted SHA-256 hashing helper for local fallback auth (never stores plaintext passwords)
const createSalt = () => {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
};

const hashPassword = async (password, salt) => {
  const input = `${salt}:${password}`;
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  throw new Error('Secure Web Crypto hashing is unavailable in this environment.');
};

const verifyPasswordRecord = async (userRecord, password) => {
  if (userRecord.passwordHash && userRecord.passwordSalt) {
    const candidate = await hashPassword(password, userRecord.passwordSalt);
    return candidate === userRecord.passwordHash;
  }
  // Legacy plaintext record compatibility (auto-upgraded on successful login)
  return typeof userRecord.password === 'string' && userRecord.password === password;
};

class IsolatedAccountStore {
  constructor() {
    this.subscribers = new Set();
  }

  getBucketKey(uid) {
    if (!uid) throw new Error('Authentication required: missing user UID.');
    return `${ACCOUNT_BUCKET_PREFIX}${uid}`;
  }

  // One-time non-destructive migration of a user's own records from the old shared key
  migrateLegacyForUid(uid) {
    if (!uid) return;
    try {
      const legacyRaw = localStorage.getItem(LEGACY_SHARED_KEY);
      if (!legacyRaw) return;
      const legacyDb = JSON.parse(legacyRaw);
      if (!legacyDb || typeof legacyDb !== 'object') return;

      const bucketKey = this.getBucketKey(uid);
      const existingRaw = localStorage.getItem(bucketKey);
      const bucket = existingRaw ? JSON.parse(existingRaw) : {};
      let migratedAny = false;
      let legacyChanged = false;

      for (const collectionName of Object.keys(legacyDb)) {
        const items = Array.isArray(legacyDb[collectionName]) ? legacyDb[collectionName] : [];
        const owned = [];
        const remaining = [];

        for (const item of items) {
          if (!item) continue;
          const isOwnedProfile = collectionName === 'users' && (item.id === uid || item.uid === uid);
          const isOwnedDoc = USER_SCOPED_COLLECTIONS.has(collectionName) && item.userId === uid;
          if (isOwnedProfile || isOwnedDoc) {
            owned.push(item);
            legacyChanged = true;
          } else {
            remaining.push(item);
          }
        }

        if (owned.length > 0) {
          const currentList = Array.isArray(bucket[collectionName]) ? bucket[collectionName] : [];
          const existingIds = new Set(currentList.map((i) => i.id));
          for (const rec of owned) {
            if (!existingIds.has(rec.id)) {
              currentList.push(rec);
              migratedAny = true;
            }
          }
          bucket[collectionName] = currentList;
          legacyDb[collectionName] = remaining;
        }
      }

      if (migratedAny) {
        localStorage.setItem(bucketKey, JSON.stringify(bucket));
      }
      if (legacyChanged) {
        const hasAnyLeft = Object.values(legacyDb).some(
          (arr) => Array.isArray(arr) && arr.length > 0
        );
        if (hasAnyLeft) {
          localStorage.setItem(LEGACY_SHARED_KEY, JSON.stringify(legacyDb));
        } else {
          localStorage.removeItem(LEGACY_SHARED_KEY);
        }
      }
    } catch (err) {
      console.warn('Legacy per-account migration skipped:', err);
    }
  }

  getBucket(uid) {
    this.migrateLegacyForUid(uid);
    try {
      const raw = localStorage.getItem(this.getBucketKey(uid));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  saveBucket(uid, data) {
    localStorage.setItem(this.getBucketKey(uid), JSON.stringify(data));
    this.notifySubscribers(uid);
  }

  notifySubscribers(uid) {
    this.subscribers.forEach((entry) => {
      if (entry.uid === uid) {
        try {
          entry.cb();
        } catch (e) {
          console.error('Subscriber error', e);
        }
      }
    });
  }

  subscribe(uid, cb) {
    const entry = { uid, cb };
    this.subscribers.add(entry);
    return () => this.subscribers.delete(entry);
  }
}

const accountStore = new IsolatedAccountStore();

class LocalAuthManager {
  constructor() {
    this.storageKey = 'smart_student_current_user';
    this.usersKey = 'smart_student_auth_users';
    this.listeners = new Set();
  }

  getCurrentUser() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setCurrentUser(user) {
    if (user) {
      localStorage.setItem(this.storageKey, JSON.stringify(user));
    } else {
      localStorage.removeItem(this.storageKey);
    }
    this.listeners.forEach((cb) => cb(user));
  }

  getRegisteredUsers() {
    try {
      const raw = localStorage.getItem(this.usersKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  saveRegisteredUser(userData) {
    const users = this.getRegisteredUsers();
    const index = users.findIndex((u) => u.email.toLowerCase() === userData.email.toLowerCase());
    if (index >= 0) {
      const merged = { ...users[index], ...userData };
      if (merged.passwordHash && merged.passwordSalt) {
        delete merged.password;
      }
      users[index] = merged;
    } else {
      const clean = { ...userData };
      if (clean.passwordHash && clean.passwordSalt) {
        delete clean.password;
      }
      users.push(clean);
    }
    localStorage.setItem(this.usersKey, JSON.stringify(users));
  }

  findUserByRollNumber(rollNumber) {
    const normalized = String(rollNumber || '').trim().toUpperCase();
    if (!normalized) return null;
    return this.getRegisteredUsers().find(
      (u) => u.rollNumber && u.rollNumber.toUpperCase() === normalized
    ) || null;
  }
}

const localAuthManager = new LocalAuthManager();

// Returns the currently authenticated UID or throws if unauthenticated
const requireAuthenticatedUid = () => {
  if (isRealFirebaseConfigured && auth) {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Authentication required. Please log in to continue.');
    return uid;
  }
  const uid = localAuthManager.getCurrentUser()?.uid;
  if (!uid) throw new Error('Authentication required. Please log in to continue.');
  return uid;
};

// Firebase Auth API Wrappers
export const authServiceWrapper = {
  getCurrentUid: () => {
    if (isRealFirebaseConfigured && auth) return auth.currentUser?.uid || null;
    return localAuthManager.getCurrentUser()?.uid || null;
  },

  findEmailByRollNumberLocal: (rollNumber) => {
    if (isRealFirebaseConfigured && auth) return null;
    const found = localAuthManager.findUserByRollNumber(rollNumber);
    return found ? found.email : null;
  },

  checkLocalAccountAvailability: (email, rollNumber) => {
    if (isRealFirebaseConfigured && auth) return;
    const users = localAuthManager.getRegisteredUsers();
    const normEmail = String(email || '').toLowerCase().trim();
    const normRoll = String(rollNumber || '').toLowerCase().trim();
    if (normEmail && users.some((u) => u.email.toLowerCase() === normEmail)) {
      throw new Error('An account with this email address already exists.');
    }
    if (normRoll && users.some((u) => u.rollNumber && u.rollNumber.toLowerCase() === normRoll)) {
      throw new Error('An account with this roll number already exists.');
    }
  },

  syncLocalUserMetadata: (uid, updates = {}) => {
    if (isRealFirebaseConfigured && auth) return;
    const users = localAuthManager.getRegisteredUsers();
    const idx = users.findIndex((u) => u.uid === uid);
    if (idx >= 0) {
      if (updates.studentName) users[idx].displayName = updates.studentName.trim();
      if (updates.rollNumber) users[idx].rollNumber = updates.rollNumber.trim().toUpperCase();
      if (updates.department) users[idx].department = updates.department;
      if (updates.academicYear) users[idx].academicYear = updates.academicYear;
      localStorage.setItem(localAuthManager.usersKey, JSON.stringify(users));
    }
  },

  resetLocalPasswordByEmail: async (email, newPassword) => {
    if (isRealFirebaseConfigured && auth) return;
    const users = localAuthManager.getRegisteredUsers();
    const normEmail = String(email || '').toLowerCase().trim();
    const idx = users.findIndex((u) => u.email.toLowerCase() === normEmail);
    if (idx < 0) {
      throw new Error('No local account found with this email address.');
    }
    const passwordSalt = createSalt();
    const passwordHash = await hashPassword(newPassword, passwordSalt);
    users[idx] = { ...users[idx], passwordHash, passwordSalt };
    delete users[idx].password;
    localStorage.setItem(localAuthManager.usersKey, JSON.stringify(users));
  },

  signInWithEmail: async (email, password) => {
    if (isRealFirebaseConfigured && auth) {
      return await fbSignIn(auth, email, password);
    }
    const users = localAuthManager.getRegisteredUsers();
    const normalized = email.toLowerCase().trim();
    const user = users.find(
      (u) =>
        u.email.toLowerCase() === normalized ||
        (u.rollNumber && u.rollNumber.toLowerCase() === normalized)
    );
    if (!user) {
      throw new Error('No user account found with this email or roll number.');
    }
    const isValid = await verifyPasswordRecord(user, password);
    if (!isValid) {
      throw new Error('Incorrect password. Please verify your credentials.');
    }
    // Non-destructively upgrade legacy plaintext password to salted SHA-256
    if (!user.passwordHash || !user.passwordSalt) {
      const passwordSalt = createSalt();
      const passwordHash = await hashPassword(password, passwordSalt);
      const upgraded = { ...user, passwordHash, passwordSalt };
      delete upgraded.password;
      localAuthManager.saveRegisteredUser(upgraded);
    }
    const sessionUser = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || user.studentName,
      emailVerified: true
    };
    localAuthManager.setCurrentUser(sessionUser);
    return { user: sessionUser };
  },

  signUpWithEmail: async (email, password, displayName, rollNumber, department, academicYear) => {
    if (isRealFirebaseConfigured && auth) {
      const credential = await fbCreateUser(auth, email, password);
      await fbUpdateProfile(credential.user, { displayName });
      return credential;
    }
    const users = localAuthManager.getRegisteredUsers();
    const normalized = email.toLowerCase().trim();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email address already exists.');
    }
    if (
      users.some(
        (u) => u.rollNumber && u.rollNumber.toLowerCase() === rollNumber.toLowerCase().trim()
      )
    ) {
      throw new Error('An account with this roll number already exists.');
    }

    const uid = 'stu_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
    const passwordSalt = createSalt();
    const passwordHash = await hashPassword(password, passwordSalt);
    const newUser = {
      uid,
      email: normalized,
      passwordHash,
      passwordSalt,
      displayName,
      rollNumber: rollNumber.trim().toUpperCase(),
      department,
      academicYear,
      emailVerified: true,
      createdAt: new Date().toISOString()
    };
    localAuthManager.saveRegisteredUser(newUser);

    const sessionUser = {
      uid: newUser.uid,
      email: newUser.email,
      displayName: newUser.displayName,
      emailVerified: true
    };
    localAuthManager.setCurrentUser(sessionUser);
    return { user: sessionUser };
  },

  sendFirebasePasswordReset: async (email) => {
    if (isRealFirebaseConfigured && auth) {
      return await fbResetPassword(auth, email);
    }
    return null;
  },

  signOutUser: async () => {
    if (isRealFirebaseConfigured && auth) {
      return await fbSignOut(auth);
    }
    localAuthManager.setCurrentUser(null);
  },

  onAuthStateChange: (callback) => {
    if (isRealFirebaseConfigured && auth) {
      return fbOnAuthStateChanged(auth, callback);
    }
    localAuthManager.listeners.add(callback);
    callback(localAuthManager.getCurrentUser());
    return () => localAuthManager.listeners.delete(callback);
  },

  updateUserPassword: async (newPassword) => {
    if (isRealFirebaseConfigured && auth && auth.currentUser) {
      return await fbUpdatePassword(auth.currentUser, newPassword);
    }
    const current = localAuthManager.getCurrentUser();
    if (!current) throw new Error('No student is currently logged in.');
    const users = localAuthManager.getRegisteredUsers();
    const user = users.find((u) => u.uid === current.uid);
    if (user) {
      const passwordSalt = createSalt();
      const passwordHash = await hashPassword(newPassword, passwordSalt);
      const updated = { ...user, passwordHash, passwordSalt };
      delete updated.password;
      localAuthManager.saveRegisteredUser(updated);
    }
  }
};

// Strictly UID-scoped Firestore Collection & Document Operations
export const dbWrapper = {
  // Get collection items strictly belonging to the authenticated user
  getItems: async (collectionName, filters = []) => {
    const activeUid = requireAuthenticatedUid();
    const isUserScoped = USER_SCOPED_COLLECTIONS.has(collectionName);

    if (collectionName === 'users') {
      const profile = await dbWrapper.getDocById('users', activeUid);
      if (!profile) return [];
      const matchesFilters = filters.every(
        ({ field, op, value }) => op !== '==' || profile[field] === value
      );
      return matchesFilters ? [profile] : [];
    }

    // Prevent querying another user's records
    const userIdFilter = filters.find((f) => f.field === 'userId' && f.op === '==');
    if (isUserScoped && userIdFilter && userIdFilter.value !== activeUid) {
      throw new Error("Permission denied: cannot read another student's records.");
    }

    if (isRealFirebaseConfigured && db) {
      let q = fbCollection(db, collectionName);
      const queryConstraints = [];
      if (isUserScoped) {
        queryConstraints.push(fbWhere('userId', '==', activeUid));
      }
      for (const f of filters) {
        if (isUserScoped && f.field === 'userId') continue;
        queryConstraints.push(fbWhere(f.field, f.op, f.value));
      }
      if (queryConstraints.length > 0) {
        q = fbQuery(q, ...queryConstraints);
      }
      const snapshot = await fbGetDocs(q);
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    }

    // UID-isolated local fallback bucket
    const bucket = accountStore.getBucket(activeUid);
    const collectionData = Array.isArray(bucket[collectionName]) ? bucket[collectionName] : [];
    let result = isUserScoped
      ? collectionData.filter((item) => item.userId === activeUid)
      : [...collectionData];

    filters.forEach(({ field, op, value }) => {
      if (op === '==') {
        result = result.filter((item) => item[field] === value);
      }
    });

    return result;
  },

  // Get single doc with ownership enforcement
  getDocById: async (collectionName, docId) => {
    const activeUid = requireAuthenticatedUid();
    if (collectionName === 'users' && docId !== activeUid) {
      throw new Error("Permission denied: cannot read another student's profile.");
    }

    if (isRealFirebaseConfigured && db) {
      const docRef = fbDoc(db, collectionName, docId);
      const docSnap = await fbGetDoc(docRef);
      if (!docSnap.exists()) return null;
      const data = { id: docSnap.id, ...docSnap.data() };
      if (USER_SCOPED_COLLECTIONS.has(collectionName) && data.userId !== activeUid) {
        throw new Error("Permission denied: cannot read another student's record.");
      }
      return data;
    }

    const bucket = accountStore.getBucket(activeUid);
    const list = Array.isArray(bucket[collectionName]) ? bucket[collectionName] : [];
    const item = list.find((i) => i.id === docId);
    if (!item) return null;
    if (USER_SCOPED_COLLECTIONS.has(collectionName) && item.userId !== activeUid) {
      throw new Error("Permission denied: cannot read another student's record.");
    }
    return { ...item };
  },

  // Add document strictly stamped with authenticated UID
  addItem: async (collectionName, data) => {
    const activeUid = requireAuthenticatedUid();
    const isUserScoped = USER_SCOPED_COLLECTIONS.has(collectionName);

    if (isUserScoped && data.userId && data.userId !== activeUid) {
      throw new Error("Permission denied: cannot create records for another student.");
    }

    const payload = isUserScoped ? { ...data, userId: activeUid } : { ...data };

    if (isRealFirebaseConfigured && db) {
      const docRef = await fbAddDoc(fbCollection(db, collectionName), {
        ...payload,
        createdAt: Timestamp.now()
      });
      return { id: docRef.id, ...payload };
    }

    const bucket = accountStore.getBucket(activeUid);
    const list = Array.isArray(bucket[collectionName]) ? bucket[collectionName] : [];
    const id = collectionName.substring(0, 3) + '_' + Math.random().toString(36).substring(2, 9);
    const newDoc = {
      id,
      ...payload,
      createdAt: payload.createdAt || new Date().toISOString()
    };
    list.push(newDoc);
    bucket[collectionName] = list;
    accountStore.saveBucket(activeUid, bucket);
    return newDoc;
  },

  // Set / Upsert document with explicit ID (e.g. users/{uid})
  setItem: async (collectionName, docId, data, merge = true) => {
    const activeUid = requireAuthenticatedUid();
    if (collectionName === 'users' && docId !== activeUid) {
      throw new Error("Permission denied: cannot modify another student's profile.");
    }
    const isUserScoped = USER_SCOPED_COLLECTIONS.has(collectionName);
    if (isUserScoped && data.userId && data.userId !== activeUid) {
      throw new Error("Permission denied: cannot write records for another student.");
    }
    const payload = isUserScoped ? { ...data, userId: activeUid } : { ...data };

    if (isRealFirebaseConfigured && db) {
      const docRef = fbDoc(db, collectionName, docId);
      await fbSetDoc(docRef, payload, { merge });
      return { id: docId, ...payload };
    }

    const bucket = accountStore.getBucket(activeUid);
    const list = Array.isArray(bucket[collectionName]) ? bucket[collectionName] : [];
    const index = list.findIndex((i) => i.id === docId);
    if (index >= 0) {
      list[index] = merge ? { ...list[index], ...payload } : { id: docId, ...payload };
    } else {
      list.push({ id: docId, ...payload, createdAt: payload.createdAt || new Date().toISOString() });
    }
    bucket[collectionName] = list;
    accountStore.saveBucket(activeUid, bucket);
    return { id: docId, ...payload };
  },

  // Update doc with ownership enforcement (never allows reassigning userId)
  updateItem: async (collectionName, docId, updates) => {
    const activeUid = requireAuthenticatedUid();
    if (collectionName === 'users' && docId !== activeUid) {
      throw new Error("Permission denied: cannot update another student's profile.");
    }
    const isUserScoped = USER_SCOPED_COLLECTIONS.has(collectionName);
    if (isUserScoped && 'userId' in updates && updates.userId !== activeUid) {
      throw new Error('Permission denied: cannot reassign record ownership.');
    }

    if (isRealFirebaseConfigured && db) {
      const docRef = fbDoc(db, collectionName, docId);
      if (isUserScoped) {
        const snap = await fbGetDoc(docRef);
        if (!snap.exists()) throw new Error(`Document ${docId} not found in ${collectionName}`);
        if (snap.data().userId !== activeUid) {
          throw new Error("Permission denied: cannot update another student's record.");
        }
      }
      await fbUpdateDoc(docRef, { ...updates, updatedAt: Timestamp.now() });
      return { id: docId, ...updates };
    }

    const bucket = accountStore.getBucket(activeUid);
    const list = Array.isArray(bucket[collectionName]) ? bucket[collectionName] : [];
    const index = list.findIndex((i) => i.id === docId);
    if (index < 0) {
      throw new Error(`Document ${docId} not found in ${collectionName}`);
    }
    if (isUserScoped && list[index].userId !== activeUid) {
      throw new Error("Permission denied: cannot update another student's record.");
    }
    list[index] = { ...list[index], ...updates, updatedAt: new Date().toISOString() };
    bucket[collectionName] = list;
    accountStore.saveBucket(activeUid, bucket);
    return list[index];
  },

  // Delete doc with ownership enforcement
  deleteItem: async (collectionName, docId) => {
    const activeUid = requireAuthenticatedUid();
    if (collectionName === 'users' && docId !== activeUid) {
      throw new Error("Permission denied: cannot delete another student's profile.");
    }
    const isUserScoped = USER_SCOPED_COLLECTIONS.has(collectionName);

    if (isRealFirebaseConfigured && db) {
      const docRef = fbDoc(db, collectionName, docId);
      if (isUserScoped) {
        const snap = await fbGetDoc(docRef);
        if (!snap.exists()) return true;
        if (snap.data().userId !== activeUid) {
          throw new Error("Permission denied: cannot delete another student's record.");
        }
      }
      await fbDeleteDoc(docRef);
      return true;
    }

    const bucket = accountStore.getBucket(activeUid);
    const list = Array.isArray(bucket[collectionName]) ? bucket[collectionName] : [];
    const target = list.find((i) => i.id === docId);
    if (target && isUserScoped && target.userId !== activeUid) {
      throw new Error("Permission denied: cannot delete another student's record.");
    }
    bucket[collectionName] = list.filter((i) => i.id !== docId);
    accountStore.saveBucket(activeUid, bucket);
    return true;
  },

  // Real-time listener strictly scoped to the authenticated user's UID
  onDataChange: (collectionName, filters, onNext) => {
    let activeUid;
    try {
      activeUid = requireAuthenticatedUid();
    } catch {
      onNext([]);
      return () => {};
    }

    const isUserScoped = USER_SCOPED_COLLECTIONS.has(collectionName);
    const userIdFilter = (filters || []).find((f) => f.field === 'userId' && f.op === '==');
    if (isUserScoped && userIdFilter && userIdFilter.value !== activeUid) {
      console.warn("Blocked cross-user listener attempt on", collectionName);
      onNext([]);
      return () => {};
    }

    if (isRealFirebaseConfigured && db) {
      let q = fbCollection(db, collectionName);
      const queryConstraints = [];
      if (isUserScoped) {
        queryConstraints.push(fbWhere('userId', '==', activeUid));
      }
      for (const f of filters || []) {
        if (isUserScoped && f.field === 'userId') continue;
        queryConstraints.push(fbWhere(f.field, f.op, f.value));
      }
      if (queryConstraints.length > 0) {
        q = fbQuery(q, ...queryConstraints);
      }
      return fbOnSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          onNext(items);
        },
        (error) => {
          console.error(`Firestore listener error on ${collectionName}:`, error);
          onNext([]);
        }
      );
    }

    const runQuery = () => {
      const bucket = accountStore.getBucket(activeUid);
      let list = Array.isArray(bucket[collectionName]) ? bucket[collectionName] : [];
      if (isUserScoped) {
        list = list.filter((item) => item.userId === activeUid);
      }
      if (filters && filters.length > 0) {
        filters.forEach(({ field, op, value }) => {
          if (op === '==') {
            list = list.filter((item) => item[field] === value);
          }
        });
      }
      onNext(list);
    };

    runQuery();
    return accountStore.subscribe(activeUid, runQuery);
  }
};

export { app, auth, db };
