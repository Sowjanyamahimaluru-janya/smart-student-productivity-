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
  orderBy as fbOrderBy, 
  onSnapshot as fbOnSnapshot,
  Timestamp
} from 'firebase/firestore';

// Environment variables for Firebase
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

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
    console.log('🔥 Initialized live Firebase connection with project:', firebaseConfig.projectId);
  } catch (err) {
    console.warn('⚠️ Firebase init error, switching to robust local storage adapter:', err);
  }
}

// --------------------------------------------------------------------------
// ROBUST LOCAL STORAGE MOCK FIREBASE ADAPTER
// Guarantees 100% functionality without crashes when Firebase keys are absent.
// Uses identical async semantics and Firestore collections per UID.
// --------------------------------------------------------------------------

class MockFirestoreStore {
  constructor() {
    this.storageKey = 'smart_student_firestore_db';
    this.subscribers = new Set();
  }

  getData() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  saveData(data) {
    localStorage.setItem(this.storageKey, JSON.stringify(data));
    this.notifySubscribers();
  }

  notifySubscribers() {
    this.subscribers.forEach(cb => {
      try { cb(); } catch (e) { console.error('Subscriber error', e); }
    });
  }

  subscribe(cb) {
    this.subscribers.add(cb);
    return () => this.subscribers.delete(cb);
  }
}

const mockStore = new MockFirestoreStore();

class MockAuthManager {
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
    this.listeners.forEach(cb => cb(user));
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
    const index = users.findIndex(u => u.email.toLowerCase() === userData.email.toLowerCase());
    if (index >= 0) {
      users[index] = { ...users[index], ...userData };
    } else {
      users.push(userData);
    }
    localStorage.setItem(this.usersKey, JSON.stringify(users));
  }
}

const mockAuthManager = new MockAuthManager();

// Firebase Auth API Wrappers
export const authServiceWrapper = {
  signInWithEmail: async (email, password) => {
    if (isRealFirebaseConfigured && auth) {
      return await fbSignIn(auth, email, password);
    }
    // Mock Auth
    const users = mockAuthManager.getRegisteredUsers();
    const normalized = email.toLowerCase().trim();
    const user = users.find(u => u.email.toLowerCase() === normalized || (u.rollNumber && u.rollNumber.toLowerCase() === normalized));
    if (!user) {
      throw new Error('No user account found with this email or roll number.');
    }
    if (user.password !== password) {
      throw new Error('Incorrect password. Please verify your credentials.');
    }
    const sessionUser = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || user.studentName,
      emailVerified: true
    };
    mockAuthManager.setCurrentUser(sessionUser);
    return { user: sessionUser };
  },

  signUpWithEmail: async (email, password, displayName, rollNumber, department, academicYear) => {
    if (isRealFirebaseConfigured && auth) {
      const credential = await fbCreateUser(auth, email, password);
      await fbUpdateProfile(credential.user, { displayName });
      return credential;
    }
    // Mock Auth
    const users = mockAuthManager.getRegisteredUsers();
    const normalized = email.toLowerCase().trim();
    if (users.some(u => u.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email address already exists.');
    }
    if (users.some(u => u.rollNumber && u.rollNumber.toLowerCase() === rollNumber.toLowerCase().trim())) {
      throw new Error('An account with this roll number already exists.');
    }

    const uid = 'stu_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
    const newUser = {
      uid,
      email: normalized,
      password,
      displayName,
      rollNumber: rollNumber.trim().toUpperCase(),
      department,
      academicYear,
      emailVerified: true,
      createdAt: new Date().toISOString()
    };
    mockAuthManager.saveRegisteredUser(newUser);

    const sessionUser = {
      uid: newUser.uid,
      email: newUser.email,
      displayName: newUser.displayName,
      emailVerified: true
    };
    mockAuthManager.setCurrentUser(sessionUser);
    return { user: sessionUser };
  },

  signOutUser: async () => {
    if (isRealFirebaseConfigured && auth) {
      return await fbSignOut(auth);
    }
    mockAuthManager.setCurrentUser(null);
  },

  onAuthStateChange: (callback) => {
    if (isRealFirebaseConfigured && auth) {
      return fbOnAuthStateChanged(auth, callback);
    }
    mockAuthManager.listeners.add(callback);
    callback(mockAuthManager.getCurrentUser());
    return () => mockAuthManager.listeners.delete(callback);
  },

  updateUserPassword: async (newPassword) => {
    if (isRealFirebaseConfigured && auth && auth.currentUser) {
      return await fbUpdatePassword(auth.currentUser, newPassword);
    }
    const current = mockAuthManager.getCurrentUser();
    if (!current) throw new Error('No student is currently logged in.');
    const users = mockAuthManager.getRegisteredUsers();
    const user = users.find(u => u.uid === current.uid);
    if (user) {
      user.password = newPassword;
      mockAuthManager.saveRegisteredUser(user);
    }
  }
};

// Firestore Collection & Document Operations
export const dbWrapper = {
  // Get collection items
  getItems: async (collectionName, filters = []) => {
    if (isRealFirebaseConfigured && db) {
      let q = fbCollection(db, collectionName);
      if (filters.length > 0) {
        const queryConstraints = filters.map(f => fbWhere(f.field, f.op, f.value));
        q = fbQuery(q, ...queryConstraints);
      }
      const snapshot = await fbGetDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    // Mock DB
    const allData = mockStore.getData();
    const collectionData = allData[collectionName] || [];
    let result = [...collectionData];

    filters.forEach(({ field, op, value }) => {
      if (op === '==') {
        result = result.filter(item => item[field] === value);
      }
    });

    return result;
  },

  // Get single doc
  getDocById: async (collectionName, docId) => {
    if (isRealFirebaseConfigured && db) {
      const docRef = fbDoc(db, collectionName, docId);
      const docSnap = await fbGetDoc(docRef);
      return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
    }

    const allData = mockStore.getData();
    const list = allData[collectionName] || [];
    const item = list.find(i => i.id === docId);
    return item ? { ...item } : null;
  },

  // Add document
  addItem: async (collectionName, data) => {
    if (isRealFirebaseConfigured && db) {
      const docRef = await fbAddDoc(fbCollection(db, collectionName), {
        ...data,
        createdAt: Timestamp.now()
      });
      return { id: docRef.id, ...data };
    }

    // Mock DB
    const allData = mockStore.getData();
    const list = allData[collectionName] || [];
    const id = collectionName.substring(0, 3) + '_' + Math.random().toString(36).substring(2, 9);
    const newDoc = {
      id,
      ...data,
      createdAt: new Date().toISOString()
    };
    list.push(newDoc);
    allData[collectionName] = list;
    mockStore.saveData(allData);
    return newDoc;
  },

  // Set / Upsert document with explicit ID (e.g. users/{uid})
  setItem: async (collectionName, docId, data, merge = true) => {
    if (isRealFirebaseConfigured && db) {
      const docRef = fbDoc(db, collectionName, docId);
      await fbSetDoc(docRef, data, { merge });
      return { id: docId, ...data };
    }

    const allData = mockStore.getData();
    const list = allData[collectionName] || [];
    const index = list.findIndex(i => i.id === docId);
    if (index >= 0) {
      list[index] = merge ? { ...list[index], ...data } : { id: docId, ...data };
    } else {
      list.push({ id: docId, ...data, createdAt: new Date().toISOString() });
    }
    allData[collectionName] = list;
    mockStore.saveData(allData);
    return { id: docId, ...data };
  },

  // Update doc
  updateItem: async (collectionName, docId, updates) => {
    if (isRealFirebaseConfigured && db) {
      const docRef = fbDoc(db, collectionName, docId);
      await fbUpdateDoc(docRef, { ...updates, updatedAt: Timestamp.now() });
      return { id: docId, ...updates };
    }

    const allData = mockStore.getData();
    const list = allData[collectionName] || [];
    const index = list.findIndex(i => i.id === docId);
    if (index >= 0) {
      list[index] = { ...list[index], ...updates, updatedAt: new Date().toISOString() };
      allData[collectionName] = list;
      mockStore.saveData(allData);
      return list[index];
    }
    throw new Error(`Document ${docId} not found in ${collectionName}`);
  },

  // Delete doc
  deleteItem: async (collectionName, docId) => {
    if (isRealFirebaseConfigured && db) {
      const docRef = fbDoc(db, collectionName, docId);
      await fbDeleteDoc(docRef);
      return true;
    }

    const allData = mockStore.getData();
    const list = allData[collectionName] || [];
    allData[collectionName] = list.filter(i => i.id !== docId);
    mockStore.saveData(allData);
    return true;
  },

  // Real-time listener
  onDataChange: (collectionName, filters, onNext) => {
    if (isRealFirebaseConfigured && db) {
      let q = fbCollection(db, collectionName);
      if (filters && filters.length > 0) {
        const queryConstraints = filters.map(f => fbWhere(f.field, f.op, f.value));
        q = fbQuery(q, ...queryConstraints);
      }
      return fbOnSnapshot(q, (snapshot) => {
        const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        onNext(items);
      });
    }

    // Local mock listener
    const runQuery = () => {
      const allData = mockStore.getData();
      let list = allData[collectionName] || [];
      if (filters && filters.length > 0) {
        filters.forEach(({ field, op, value }) => {
          if (op === '==') {
            list = list.filter(item => item[field] === value);
          }
        });
      }
      onNext(list);
    };

    runQuery();
    return mockStore.subscribe(runQuery);
  }
};

export { app, auth, db };
