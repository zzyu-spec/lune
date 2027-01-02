// lune 로그인·동기화 (하루결과 같은 Firebase 프로젝트, 같은 계정)
import * as sdk from './vendor/firebase-vendor.js';

// 공개용 웹 설정이에요. 비밀번호나 관리자 키가 아니에요.
const CONFIG = {
  apiKey: 'AIzaSyClFQlfSb4XzKaJh9rsPFCHjHLomJukjLc',
  authDomain: 'harugyeol-e7866.firebaseapp.com',
  projectId: 'harugyeol-e7866',
  appId: '1:498163753241:web:18e06bae3e82f117cca588'
};
const REV_KEY = 'lune:rev';
const OWNER_KEY = 'lune:owner';
const HARU_PREFIX = '~harugyeol-key~';

const fbApp = sdk.getApps().find((a) => a.name === 'lune') || sdk.initializeApp(CONFIG, 'lune');
const auth = sdk.getAuth(fbApp);
auth.languageCode = 'ko';
const fdb = sdk.initializeFirestore(fbApp, {});

const cloud = {
  state: 'loading', email: '', sync: '', error: '',
  signIn, signUp, resend, checkVerified, signOut: doSignOut, syncNow: () => push(), notice: '',
  idToken: () => (auth.currentUser ? auth.currentUser.getIdToken() : Promise.reject(new Error('로그인이 필요합니다.')))
};
window.luneCloud = cloud;
const emit = () => window.dispatchEvent(new CustomEvent('lune-cloud'));
const app = () => window.luneApp;
let revision = Number(localStorage.getItem(REV_KEY) || 0);
let unsubscribe = null, pushTimer = null, pushing = false, again = false;

const ref = () => sdk.doc(fdb, 'users', auth.currentUser.uid, 'lune', 'current');
const setRev = (r) => { revision = r; localStorage.setItem(REV_KEY, String(r)); };
const message = (e) => {
  const code = (e && e.code) || '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return '이메일 또는 비밀번호가 올바르지 않습니다.';
  if (code.includes('email-already-in-use')) return '이미 가입된 이메일입니다.';
  if (code.includes('weak-password')) return '비밀번호는 6자 이상이어야 합니다.';
  if (code.includes('invalid-email')) return '이메일 형식이 올바르지 않습니다.';
  if (code.includes('too-many-requests')) return '요청이 많습니다. 잠시 후 다시 시도하세요.';
  if (code.includes('network')) return '인터넷 연결을 확인하세요.';
  if (code.includes('permission-denied')) return '서버 저장 권한이 없습니다. Firebase 규칙을 먼저 변경하세요.';
  return '문제가 발생했습니다. 잠시 후 다시 시도하세요.';
};

async function signIn(email, password) {
  cloud.error = '';
  try {
    await sdk.setPersistence(auth, sdk.browserLocalPersistence);
    const cred = await sdk.signInWithEmailAndPassword(auth, email, password);
    if (!cred.user.emailVerified) { toVerify(cred.user, '이메일 인증이 완료되지 않았습니다. 메일의 링크로 인증한 뒤 인증 완료를 누르세요.'); return false; }
    return true;
  } catch (e) { cloud.error = message(e); emit(); return false; }
}
function toVerify(user, notice) {
  cloud.state = 'verify'; cloud.email = user.email || ''; cloud.error = ''; cloud.notice = notice; emit();
}
async function signUp(email, password) {
  cloud.error = ''; cloud.notice = '';
  try {
    await sdk.setPersistence(auth, sdk.browserLocalPersistence);
    const cred = await sdk.createUserWithEmailAndPassword(auth, email, password);
    try { await sdk.sendEmailVerification(cred.user); toVerify(cred.user, '인증 메일을 보냈습니다. 메일의 링크로 인증한 뒤 인증 완료를 누르세요.'); }
    catch (e) { toVerify(cred.user, '가입은 완료되었지만 인증 메일을 보내지 못했습니다. 인증 메일 다시 보내기를 누르세요.'); }
    return true;
  } catch (e) { cloud.error = message(e); emit(); return false; }
}
async function resend() {
  if (!auth.currentUser) return;
  cloud.error = '';
  try { await sdk.sendEmailVerification(auth.currentUser); cloud.notice = '인증 메일을 다시 보냈습니다.'; }
  catch (e) { cloud.error = message(e); }
  emit();
}
let checking = false;
async function checkVerified(quiet) {
  const user = auth.currentUser; if (!user || checking) return false;
  checking = true; if (!quiet) cloud.error = '';
  try {
    await user.reload();
    if (auth.currentUser && auth.currentUser.emailVerified) {
      await auth.currentUser.getIdToken(true);
      signedIn(auth.currentUser); return true;
    }
    if (!quiet) { cloud.error = '아직 인증되지 않았습니다. 메일의 링크를 누른 뒤 다시 시도하세요.'; emit(); }
  } catch (e) { if (!quiet) { cloud.error = message(e); emit(); } }
  finally { checking = false; }
  return false;
}
function signedIn(user) {
  if (cloud.state === 'signedIn') return;
  cloud.state = 'signedIn'; cloud.email = user.email || ''; cloud.sync = '불러오는 중…'; cloud.notice = ''; cloud.error = '';
  emit(); start();
}
async function doSignOut() {
  if (unsubscribe) unsubscribe(); unsubscribe = null;
  await sdk.signOut(auth);
}

// 서버와 맞추기
async function start() {
  const uid = auth.currentUser.uid;
  if (localStorage.getItem(OWNER_KEY) !== uid) { setRev(0); localStorage.setItem(OWNER_KEY, uid); }
  try {
    const snap = await sdk.getDocFromServer(ref());
    if (snap.exists()) {
      const d = snap.data();
      const remote = JSON.parse(d.payload);
      app().replace(app().merge(remote, app().get()), false);
      setRev(d.revision);
    }
    cloud.sync = '동기화됨';
    listen();
    await fixCatsOnce();
    await push();
  } catch (e) { cloud.sync = message(e); }
  emit();
}
// 예전에 한데 섞여 들어온 카테고리를 하루결 목록대로 한 번 나눠요 (하루결은 읽기만 해요)
async function fixCatsOnce() {
  if ((app().get().catFix || 0) >= 1) return;
  try {
    const snap = await sdk.getDocFromServer(sdk.doc(fdb, 'users', auth.currentUser.uid, 'planner', 'current'));
    if (!snap.exists()) return;
    const s = decodeKeys(snap.data()).snapshot || {};
    app().fixCats(s);
  } catch (e) { /* 다음에 다시 해요 */ }
}
function listen() {
  if (unsubscribe) unsubscribe();
  unsubscribe = sdk.onSnapshot(ref(), (snap) => {
    if (!snap.exists() || snap.metadata.hasPendingWrites) return;
    const d = snap.data();
    if (d.revision > revision) {
      app().replace(app().merge(JSON.parse(d.payload), app().get()), false);
      setRev(d.revision);
      cloud.sync = '동기화됨'; emit();
    }
  }, (e) => { cloud.sync = message(e); emit(); });
}
async function push() {
  if (!auth.currentUser) return;
  if (pushing) { again = true; return; }
  pushing = true;
  try {
    const result = await sdk.runTransaction(fdb, async (tx) => {
      const snap = await tx.get(ref());
      let data = app().get();
      let rev = 0;
      if (snap.exists()) {
        const d = snap.data(); rev = d.revision;
        if (d.revision !== revision) data = app().merge(JSON.parse(d.payload), data);
      }
      const payload = JSON.stringify(data);
      if (payload.length > 900000) throw Object.assign(new Error('too big'), { code: 'too-big' });
      tx.set(ref(), { revision: rev + 1, payload, updated_at: new Date().toISOString() });
      return { rev: rev + 1, data, merged: snap.exists() && snap.data().revision !== revision };
    });
    setRev(result.rev); dirty = false;
    if (result.merged) app().replace(result.data, false);
    cloud.sync = '동기화됨';
  } catch (e) {
    cloud.sync = e.code === 'too-big' ? '기록 용량이 너무 커서 서버에 저장하지 못했습니다.' : message(e);
  }
  pushing = false; emit();
  if (again) { again = false; push(); }
}
let dirty = false, lastResync = 0, hiddenAt = 0;
window.addEventListener('lune-saved', () => {
  if (!auth.currentUser) return;
  dirty = true; cloud.sync = '저장 중…';
  clearTimeout(pushTimer); pushTimer = setTimeout(() => { pushTimer = null; push(); }, 400);
});
// 홈 화면 앱은 뒤로 가면 멈춰요. 나갈 때는 바로 올리고, 돌아오면 서버에서 새로 받아요.
async function resync() {
  if (!auth.currentUser || Date.now() - lastResync < 2000) return;
  lastResync = Date.now();
  try {
    const snap = await sdk.getDocFromServer(ref());
    if (snap.exists()) {
      const d = snap.data();
      if (d.revision > revision) { app().replace(app().merge(JSON.parse(d.payload), app().get()), false); setRev(d.revision); }
    }
    if (hiddenAt && Date.now() - hiddenAt > 30000) listen();
    hiddenAt = 0;
    if (dirty) await push();
    cloud.sync = '동기화됨'; emit();
  } catch (e) { cloud.sync = message(e); emit(); }
}
function flush() { if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; push(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); flush(); } else { resync(); if (cloud.state === 'verify') checkVerified(true); } });
window.addEventListener('pagehide', flush);
window.addEventListener('focus', resync);
window.addEventListener('online', resync);

// 하루결 키 이름 풀기 (카테고리 나누기에서 읽기만 해요)
function decodeKeys(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(decodeKeys);
  const out = {};
  for (const [k, x] of Object.entries(v)) {
    let key = k;
    if (k.startsWith(HARU_PREFIX)) {
      const hex = k.slice(HARU_PREFIX.length);
      key = new TextDecoder().decode(Uint8Array.from(hex.match(/../g) || [], (h) => parseInt(h, 16)));
    }
    out[key] = decodeKeys(x);
  }
  return out;
}

auth.onAuthStateChanged((user) => {
  if (user && user.emailVerified) signedIn(user);
  else if (user) { if (cloud.state !== 'verify') toVerify(user, '이메일 인증이 완료되지 않았습니다. 메일의 링크로 인증한 뒤 인증 완료를 누르세요.'); }
  else {
    cloud.state = 'signedOut'; cloud.email = ''; cloud.sync = ''; cloud.notice = '';
    emit();
  }
});
