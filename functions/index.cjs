'use strict';
// lune 알림 서버: lune이 닫혀 있어도 일정·할 일 알림을 보내요.
// 하루결 알림 서버(pushApi)와 같은 Firebase 프로젝트·같은 VAPID 키·같은 실행 계정을 써요.
// 비밀 키는 Secret Manager(WEB_PUSH_PRIVATE_KEY)에만 있고 이 저장소에는 없어요.
const crypto = require('node:crypto');
const { onRequest } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { defineSecret, defineString } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const webPush = require('web-push');
const alerts = require('./alerts.js');

initializeApp();
const db = getFirestore();
const privateKey = defineSecret('WEB_PUSH_PRIVATE_KEY');
const publicKey = defineString('WEB_PUSH_PUBLIC_KEY');
const subject = defineString('WEB_PUSH_SUBJECT');
const runtimeServiceAccount = defineString('PUSH_RUNTIME_SERVICE_ACCOUNT');
const ORIGIN = 'https://zzyu-spec.github.io';
const opts = { serviceAccount: runtimeServiceAccount, region: 'asia-northeast3', minInstances: 0, maxInstances: 1, memory: '256MiB', secrets: [privateKey] };
const devices = db.collection('lunePushDevices');
const sent = db.collection('lunePushSent');
const hash = (v) => crypto.createHash('sha256').update(v).digest('hex');
const fail = (status, message) => Object.assign(new Error(message), { status });

function sender() { webPush.setVapidDetails(subject.value(), publicKey.value(), privateKey.value()); return webPush.sendNotification.bind(webPush); }
function checkSubscription(s) {
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 4096) throw fail(400, '구독 정보가 올바르지 않습니다.');
  const u = new URL(s.endpoint);
  const ok = u.hostname === 'fcm.googleapis.com' || u.hostname.endsWith('.push.apple.com') || u.hostname === 'web.push.apple.com' || u.hostname.endsWith('.push.services.mozilla.com') || u.hostname.endsWith('.notify.windows.com');
  if (u.protocol !== 'https:' || u.username || u.password || u.port || !ok) throw fail(400, '지원하지 않는 알림 서비스입니다.');
  const k = s.keys || {};
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(k.p256dh || '') || !/^[A-Za-z0-9_-]+={0,2}$/.test(k.auth || '')) throw fail(400, '구독 키가 올바르지 않습니다.');
  return { endpoint: u.href, keys: { p256dh: k.p256dh, auth: k.auth } };
}
const validZone = (z) => { try { new Intl.DateTimeFormat('en', { timeZone: z }); return typeof z === 'string' && z.length < 60; } catch (e) { return false; } };

exports.lunePushApi = onRequest({ ...opts, timeoutSeconds: 60 }, async (req, res) => {
  res.set('Cache-Control', 'no-store'); res.set('Vary', 'Origin');
  if (req.get('Origin') && req.get('Origin') !== ORIGIN) return res.status(403).json({ error: '허용되지 않은 사이트입니다.' });
  res.set('Access-Control-Allow-Origin', ORIGIN); res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type'); res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).send('');
  const path = req.path.replace(/\/$/, '') || '/';
  if (req.method === 'GET' && path === '/health') return res.json({ app: 'lune', version: 1, publicKey: publicKey.value() });
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST required' });
  try {
    const token = ((req.get('Authorization') || '').match(/^Bearer ([^\s]+)$/) || [])[1];
    if (!token) throw fail(401, '로그인이 필요합니다.');
    const user = await getAuth().verifyIdToken(token, true);
    if (user.email_verified !== true) throw fail(403, '이메일 인증이 필요합니다.');
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (Buffer.byteLength(JSON.stringify(body)) > 12000) throw fail(413, '요청 용량이 너무 큽니다.');
    if (path === '/register') {
      const subscription = checkSubscription(body.subscription);
      if (!validZone(body.timezone)) throw fail(400, '시간대를 확인하세요.');
      const id = hash(subscription.endpoint); const ref = devices.doc(id); const now = Date.now();
      const mine = await devices.where('uid', '==', user.uid).where('enabled', '==', true).get();
      if (mine.docs.filter((d) => d.id !== id).length >= 10) throw fail(409, '기기는 10대까지 연결할 수 있습니다.');
      const old = (await ref.get()).data();
      if (old && old.enabled && old.uid !== user.uid) throw fail(409, '이 기기는 다른 계정에 연결되어 있습니다.');
      await ref.set({ uid: user.uid, subscription, timezone: body.timezone, label: String(body.label || '이 기기').replace(/[\x00-\x1f]/g, '').slice(0, 60), enabled: true, createdAt: (old && old.createdAt) || now, updatedAt: now, activatedAt: old && old.enabled ? old.activatedAt || now : now, expiresAt: now + 60 * 86400000 });
      return res.json({ id, expiresAt: now + 60 * 86400000 });
    }
    if (!/^[a-f0-9]{64}$/.test(body.id || '')) throw fail(400, '기기 정보가 필요합니다.');
    const ref = devices.doc(body.id); const dev = (await ref.get()).data();
    if (!dev || dev.uid !== user.uid) throw fail(404, '이 기기를 찾을 수 없습니다.');
    if (path === '/disable') { await ref.update({ enabled: false, updatedAt: Date.now() }); return res.json({ disabled: true }); }
    if (path === '/status') return res.json({ enabled: dev.enabled === true && dev.expiresAt > Date.now(), expiresAt: dev.expiresAt });
    if (path === '/test') {
      if (!dev.enabled) throw fail(409, '이 기기 알림을 다시 켜세요.');
      try { await sender()(dev.subscription, JSON.stringify({ app: 'lune', tag: 'test:' + Date.now(), title: 'lune 알림 확인', body: 'lune이 닫혀 있어도 이렇게 표시됩니다.', route: 'today' }), { TTL: 120, urgency: 'high', timeout: 15000 }); }
      catch (e) { if ([404, 410].includes(e.statusCode)) await ref.update({ enabled: false }); throw fail(502, '알림을 보내지 못했습니다. 이 기기 알림을 다시 켜세요.'); }
      return res.json({ accepted: true });
    }
    return res.status(404).json({ error: 'Unknown action' });
  } catch (e) {
    const auth = String(e.code || '').startsWith('auth/');
    res.status(e.status || (auth ? 401 : 500)).json({ error: e.status ? e.message : auth ? '로그인 상태를 다시 확인하세요.' : '서버 요청에 실패했습니다.' });
  }
});

// 1분마다: 켜진 기기를 읽고, 사용자마다 lune 기록을 한 번 읽어서 지난 1~10분 사이에 울려야 할 알림을 보내요.
exports.luneSendScheduledPush = onSchedule({ ...opts, schedule: 'every 1 minutes', timeZone: 'UTC', timeoutSeconds: 120, retryCount: 0 }, async () => {
  const now = Date.now();
  const control = db.collection('lunePushControl').doc('scheduler');
  const last = await db.runTransaction(async (tx) => {
    const c = (await tx.get(control)).data() || {};
    if (c.leaseUntil > now) return null;
    tx.set(control, { leaseUntil: now + 110000, lastRun: c.lastRun || 0 });
    return c.lastRun || 0;
  });
  if (last === null) return;
  const from = Math.max(last || now - 120000, now - 10 * 60000);
  const send = sender(); const users = new Map();
  try {
    const list = await devices.where('enabled', '==', true).limit(50).get();
    for (const doc of list.docs) {
      const dev = doc.data();
      if (dev.expiresAt <= now) { await doc.ref.update({ enabled: false }); continue; }
      if (!users.has(dev.uid)) users.set(dev.uid, db.doc('users/' + dev.uid + '/lune/current').get().then((s) => { try { return s.exists ? JSON.parse(s.data().payload) : null; } catch (e) { return null; } }));
      const data = await users.get(dev.uid); if (!data) continue;
      for (const m of alerts.due(data, from, now, dev.timezone || 'Asia/Seoul')) {
        if (m.at < (dev.activatedAt || 0)) continue;
        const key = hash(doc.id + '|' + m.tag); const ref = sent.doc(key);
        const fresh = await db.runTransaction(async (tx) => { if ((await tx.get(ref)).exists) return false; tx.set(ref, { at: m.at, expiresAt: now + 2 * 86400000 }); return true; });
        if (!fresh) continue;
        try { await send(dev.subscription, JSON.stringify({ app: 'lune', tag: m.tag, title: m.title, body: m.body, route: m.route, date: m.date }), { TTL: 600, urgency: 'high', timeout: 15000 }); }
        catch (e) { if ([404, 410].includes(e.statusCode)) await doc.ref.update({ enabled: false }); else console.warn('lune-push', { code: e.statusCode || 0 }); }
      }
    }
    const old = await sent.where('expiresAt', '<', now).limit(100).get();
    if (!old.empty) { const b = db.batch(); old.docs.forEach((d) => b.delete(d.ref)); await b.commit(); }
  } finally {
    await control.set({ leaseUntil: 0, lastRun: now });
  }
});
