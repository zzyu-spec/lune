// lune 알림용 서비스 워커 (파일을 저장해 두지 않아요. 알림만 보여 줘요)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
// 서버가 보낸 알림 (lune이 닫혀 있을 때)
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = {}; }
  const route = ['today', 'calendar', 'todo'].includes(d.route) ? d.route : 'today';
  event.waitUntil(self.registration.showNotification(String(d.title || 'lune').slice(0, 120), {
    body: String(d.body || '').slice(0, 300), tag: String(d.tag || 'lune').slice(0, 200), icon: 'icon-192.png', badge: 'icon-192.png', data: { route }
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const route = (event.notification.data && event.notification.data.route) || 'today';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if ('focus' in c) { if ('navigate' in c) c.navigate('./#' + route).catch(() => {}); return c.focus(); }
    return self.clients.openWindow('./#' + route);
  }));
});
