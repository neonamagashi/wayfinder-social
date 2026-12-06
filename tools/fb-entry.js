import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, signOut } from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { getAnalytics, isSupported } from 'firebase/analytics';

const app = initializeApp({
  apiKey: 'AIzaSyBo0KlqMlUtszw0Xc4zK3tuuc9h6txD26c',
  authDomain: 'wayfinder-social.firebaseapp.com',
  projectId: 'wayfinder-social',
  storageBucket: 'wayfinder-social.firebasestorage.app',
  messagingSenderId: '430599186843',
  appId: '1:430599186843:web:7a04b4c796f4615431d93e',
  measurementId: 'G-SREDGL7E3D'
});
const auth = getAuth(app);
const fns = getFunctions(app, 'us-central1');
isSupported().then(ok => { if (ok) getAnalytics(app); }).catch(() => {});

const LINK_KEY = 'wf-link-email';
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

async function finishLink(){
  if (!isSignInWithEmailLink(auth, location.href)) return null;
  const email = store.get(LINK_KEY);
  if (!email) return 'need-email';
  await signInWithEmailLink(auth, email, location.href);
  store.set(LINK_KEY, null);
  history.replaceState(null, '', location.pathname);
  return 'done';
}

window.WF = {
  onUser(cb){ return onAuthStateChanged(auth, cb); },
  async google(){
    const p = new GoogleAuthProvider(); p.setCustomParameters({prompt:'select_account'});
    try { return await signInWithPopup(auth, p); }
    catch (e) { if (e.code === 'auth/popup-blocked') return signInWithRedirect(auth, p); throw e; }
  },
  emailSignIn: (e, p) => signInWithEmailAndPassword(auth, e, p),
  emailSignUp: (e, p) => createUserWithEmailAndPassword(auth, e, p),
  reset: e => sendPasswordResetEmail(auth, e, {url:location.origin + '/'}),
  async sendLink(e){ await sendSignInLinkToEmail(auth, e, {url:location.origin + '/', handleCodeInApp:true}); store.set(LINK_KEY, e); },
  finishLink,
  async finishLinkWith(e){ await signInWithEmailLink(auth, e, location.href); store.set(LINK_KEY, null); history.replaceState(null, '', location.pathname); },
  signOut: () => signOut(auth),
  call: (name, data) => httpsCallable(fns, name)(data).then(r => r.data),
  async bootstrap(){
    const res = await httpsCallable(fns, 'bootstrapUser')();
    if (res.data && res.data.refresh) await auth.currentUser.getIdToken(true);
    const t = await auth.currentUser.getIdTokenResult();
    return {...res.data, admin:!!t.claims.admin};
  }
};
window.dispatchEvent(new Event('wf-ready'));
