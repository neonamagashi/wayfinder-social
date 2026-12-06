const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { setGlobalOptions, logger } = require('firebase-functions/v2');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

initializeApp();
const db = getFirestore();
setGlobalOptions({ region: 'us-central1', maxInstances: 5 });

const ADMIN_EMAILS = ['neonamagashi@gmail.com'];
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

/* ---------- First sign-in ---------- */
exports.bootstrapUser = onCall(async req => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { uid, token } = req.auth;
  const email = String(token.email || '').toLowerCase();
  const access = (await db.doc('config/access').get()).data() || {};
  const invited = (access.allow || []).map(e => String(e).toLowerCase()).includes(email);
  const allowed = token.email_verified && (ADMIN_EMAILS.includes(email) || access.open === true || invited);
  if (!allowed) {
    if (email) await db.doc(`waitlist/${email}`).set({ email, name: token.name || null, at: FieldValue.serverTimestamp() }, { merge: true });
    await getAuth().deleteUser(uid).catch(() => {});
    return { allowed: false };
  }
  const ref = db.doc(`users/${uid}`);
  let brandId = null, created = false;

  await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (snap.exists) { brandId = snap.get('brandId'); tx.update(ref, { lastSeen: FieldValue.serverTimestamp() }); return; }
    created = true;
    const brand = db.collection('brands').doc();
    brandId = brand.id;
    tx.set(brand, { name: 'My business', ownerUid: uid, members: { [uid]: 'owner' }, createdAt: FieldValue.serverTimestamp() });
    tx.set(ref, { email: token.email || null, name: token.name || null, plan: 'free', brandId, createdAt: FieldValue.serverTimestamp(), lastSeen: FieldValue.serverTimestamp() });
    tx.set(db.doc(`stats/${today()}`), { signups: FieldValue.increment(1) }, { merge: true });
  });

  let refresh = false;
  if (ADMIN_EMAILS.includes(email) && token.email_verified && !token.admin) {
    await getAuth().setCustomUserClaims(uid, { admin: true });
    refresh = true;
    logger.info('Admin access granted', { uid });
  }
  return { allowed: true, created, brandId, refresh };
});

/* ---------- Private test access ---------- */
const requireAdmin = req => { if (!req.auth || req.auth.token.admin !== true) throw new HttpsError('permission-denied', 'Admins only.'); };
async function readAccess(){
  const a = (await db.doc('config/access').get()).data() || {};
  const w = await db.collection('waitlist').orderBy('at', 'desc').limit(200).get();
  return { allow: a.allow || [], open: a.open === true, waitlist: w.docs.map(d => ({ email: d.get('email'), at: d.get('at') ? d.get('at').toMillis() : null })) };
}
exports.getAccess = onCall(async req => { requireAdmin(req); return readAccess(); });
exports.setAccess = onCall(async req => {
  requireAdmin(req);
  const ok = e => typeof e === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
  const allow = [...new Set((req.data.allow || []).map(e => String(e).trim().toLowerCase()).filter(ok))].slice(0, 500);
  await db.doc('config/access').set({ allow, open: req.data.open === true, updatedAt: FieldValue.serverTimestamp() });
  return readAccess();
});

/* ---------- Post sender ---------- */
exports.sendDuePosts = onSchedule({ schedule: 'every 1 minutes', timeoutSeconds: 120 }, async () => {
  const due = await db.collectionGroup('posts')
    .where('status', '==', 'scheduled')
    .where('sendAt', '<=', Timestamp.now())
    .limit(100).get();
  if (due.empty) return;
  const batch = db.batch();
  due.docs.forEach(d => batch.update(d.ref, {
    status: 'manual',
    note: 'The posting service isn’t connected yet. Copy this post and share it yourself.',
    handledAt: FieldValue.serverTimestamp()
  }));
  await batch.commit();
  logger.info('Handled due posts', { count: due.size });
});

/* ---------- Daily founder stats ---------- */
exports.dailyStats = onSchedule({ schedule: '15 3 * * *', timeZone: 'America/New_York' }, async () => {
  const [users, paying, posted] = await Promise.all([
    db.collection('users').count().get(),
    db.collection('users').where('plan', '!=', 'free').count().get(),
    db.collectionGroup('posts').where('status', '==', 'posted').count().get()
  ]);
  await db.doc(`stats/${today()}`).set({
    users: users.data().count,
    paying: paying.data().count,
    postsSent: posted.data().count,
    updatedAt: FieldValue.serverTimestamp()
  }, { merge: true });
});
