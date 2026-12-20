// lune 알림 계산 (앱과 서버가 같이 써요). 일정과 할 일만 알려요.
// 일정: event.alert = '' (없음) | '0'·'10'·'30'·'60'·'1440' (시작 몇 분 전) | 'at:HH:MM' (그날 그 시간)
//       시간이 없는 종일 일정은 오전 9시를 시작으로 봐요.
// 할 일: todo.time = 'HH:MM' 이면 할 날짜(없으면 마감 날짜)의 그 시간에 알려요. 끝낸 할 일은 알리지 않아요.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.luneAlerts = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const pad = (n) => String(n).padStart(2, '0');
  const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const isTime = (s) => typeof s === 'string' && /^\d{2}:\d{2}/.test(s);
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const ymd = (d) => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  const addDays = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
  const wday = (s) => parse(s).getUTCDay();
  const evEnd = (e) => (isDate(e.endDate) && e.endDate > e.date ? e.endDate : e.date);
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);

  // 시간대(예: Asia/Seoul)의 그 날짜·시각을 실제 시각(ms)으로
  function offsetAt(ms, tz) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const p = {}; f.formatToParts(new Date(ms)).forEach((x) => { p[x.type] = x.value; });
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
  }
  function zoned(date, hm, tz) {
    const [y, m, d] = date.split('-').map(Number); const [h, mi] = hm.split(':').map(Number);
    const guess = Date.UTC(y, m - 1, d, h, mi);
    let t = guess - offsetAt(guess, tz);
    t = guess - offsetAt(t, tz);
    return t;
  }
  function todayIn(ms, tz) {
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    return f.format(new Date(ms));
  }

  const isRep = (o) => !!(o && o.repeat && o.repeat.type);
  function occursOn(o, d) {
    if (!isRep(o)) return o.date === d;
    if (!isDate(o.date) || d < o.date) return false;
    const r = o.repeat;
    if ((r.until && d > r.until) || (Array.isArray(o.skip) && o.skip.includes(d))) return false;
    if (r.type === 'daily') return true;
    if (r.type === 'weekly') return (Array.isArray(r.days) && r.days.length ? r.days : [wday(o.date)]).includes(wday(d));
    if (r.type === 'monthly') return d.slice(8) === o.date.slice(8);
    if (r.type === 'yearly') return d.slice(5) === o.date.slice(5);
    return false;
  }
  const LEAD_TEXT = { 0: '지금 시작해요', 10: '10분 뒤 시작해요', 30: '30분 뒤 시작해요', 60: '1시간 뒤 시작해요', 1440: '내일이에요' };

  // from < 알림 시각 <= to 인 알림들
  function due(db, from, to, tz) {
    const out = []; if (!db) return out;
    const deleted = db.deleted || {};
    const t0 = todayIn(from, tz);
    const days = [-1, 0, 1, 2].map((n) => addDays(t0, n));
    for (const e of Array.isArray(db.events) ? db.events : []) {
      if (!e || !e.title || !isDate(e.date) || deleted[e.id] || !e.alert) continue;
      const a = String(e.alert);
      for (const d of days) {
        if (!occursOn(e, d)) continue;
        let at, body;
        const base = isTime(e.start) ? e.start.slice(0, 5) : '09:00';
        if (a.startsWith('at:') && isTime(a.slice(3))) { at = zoned(d, a.slice(3, 8), tz); body = (isTime(e.start) ? e.start.slice(0, 5) + ' 시작' : '오늘 일정'); }
        else if (/^\d+$/.test(a)) { const min = Number(a); at = zoned(d, base, tz) - min * 60000; body = LEAD_TEXT[min] || min + '분 뒤 시작해요'; if (isTime(e.start)) body += ' · ' + e.start.slice(0, 5); }
        else continue;
        if (e.place) body += ' · ' + e.place;
        if (at > from && at <= to) out.push({ tag: 'e:' + e.id + ':' + d + ':' + at, at, title: e.title, body, route: 'calendar', date: d });
      }
    }
    for (const x of Array.isArray(db.todos) ? db.todos : []) {
      if (!x || !x.title || deleted[x.id] || !isTime(x.time)) continue;
      const hm = x.time.slice(0, 5);
      if (isRep(x)) {
        for (const d of days) {
          if (!occursOn(x, d) || (x.doneOn && x.doneOn[d])) continue;
          const at = zoned(d, hm, tz);
          if (at > from && at <= to) out.push({ tag: 't:' + x.id + ':' + d + ':' + hm, at, title: x.title, body: '할 일 · ' + hm, route: 'todo', date: d });
        }
        continue;
      }
      if (x.done) continue;
      const d = isDate(x.date) ? x.date : isDate(x.due) ? x.due : '';
      if (!d) continue;
      const at = zoned(d, hm, tz);
      const left = isDate(x.due) && !isDate(x.date) ? ' · 마감 오늘' : isDate(x.due) && x.due !== d ? ' · 마감 ' + Number(x.due.slice(5, 7)) + '/' + Number(x.due.slice(8)) : '';
      if (at > from && at <= to) out.push({ tag: 't:' + x.id + ':' + d + ':' + hm, at, title: x.title, body: '할 일 · ' + hm + left, route: 'todo', date: d });
    }
    return out.sort((p, q) => p.at - q.at);
  }
  return { due, zoned, todayIn, occursOn, addDays, diff, evEnd };
});
