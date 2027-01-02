(() => {
  'use strict';

  // ---------- 기본 데이터 ----------
  const DEFAULT_CATS = [{ name: '기본', color: '#7A7D92' }];
  // 예전에 새 기기마다 기본으로 넣던 일정 카테고리 묶음이에요. 손대지 않은 그대로면 '기본' 하나로 줄여요.
  const OLD_SEED = [['기본', '#7A7D92'], ['약속', '#B0335E'], ['알바', '#2C8A67'], ['동아리', '#2A8494'], ['OTK', '#7B4BA8'], ['강의', '#3A5694']];
  function unseed(v) {
    const c = v.categories;
    if (!Array.isArray(c) || c.length !== OLD_SEED.length) return;
    if (!c.every((x, i) => x && x.name === OLD_SEED[i][0] && String(x.color).toUpperCase() === OLD_SEED[i][1].toUpperCase())) return;
    const used = [...(v.events || []), ...(v.routines || [])].some((x) => x && x.cat && x.cat !== '기본');
    if (used) return;
    v.categories = DEFAULT_CATS.map((x) => Object.assign({}, x));
  }
  const DEFAULT_TCATS = [{ name: '기본', color: '#7A7D92' }];
  const cats = () => (db.categories && db.categories.length ? db.categories : DEFAULT_CATS);
  const tcats = () => (db.todoCats && db.todoCats.length ? db.todoCats : DEFAULT_TCATS);
  const catKey = (n) => { const i = cats().findIndex((c) => c.name === n); return 'k' + (i < 0 ? 0 : i); };
  const tcatKey = (n) => { const i = tcats().findIndex((c) => c.name === n); return 't' + (i < 0 ? 0 : i); };
  const catLabel = (n) => { const t = String(n || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]+/gu, '').replace(/\s+/g, ' ').trim(); return cn(t || n || ''); };
  const catList = (kind) => (kind === 't' ? tcats() : cats());
  const okColor = (c) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#7A7D92');
  function paintCats() {
    let el = document.getElementById('cat-style');
    if (!el) { el = document.createElement('style'); el.id = 'cat-style'; document.head.appendChild(el); }
    const rule = (k, c) => `.c-${k}{--cdot:${c};--cbg:color-mix(in srgb, ${c} 17%, var(--surface));--cfg:color-mix(in srgb, ${c} 70%, var(--ink))}`;
    // 다크 모드에서는 어두운 카테고리 색도 글자가 잘 보이도록 밝은 쪽으로 섞어요
    const dark = (k, c) => `.c-${k}{--cbg:color-mix(in srgb, ${c} 24%, var(--surface));--cfg:color-mix(in srgb, ${c} 45%, var(--ink))}`;
    el.textContent = cats().map((c, i) => rule('k' + i, okColor(c.color))).join('') + tcats().map((c, i) => rule('t' + i, okColor(c.color))).join('') + QUADS.map((q, i) => rule('q' + i, q.color)).join('')
      + '@media (prefers-color-scheme: dark){' + cats().map((c, i) => dark('k' + i, okColor(c.color))).join('') + tcats().map((c, i) => dark('t' + i, okColor(c.color))).join('') + '}';
  }
  const QUADS = [
    { title: 'DO', color: '#3A5694' },
    { title: 'Decide', color: '#2C8A67' },
    { title: 'Delegate', color: '#7B4BA8' },
    { title: 'Delete', color: '#B0335E' }
  ];
  const SLOTS = [
    { name: '오전', range: '오전 6시 – 12시', icon: 'M4 18h16M7 18a5 5 0 0 1 10 0M12 7v3M5.6 10.6l1.8 1.8M18.4 10.6l-1.8 1.8' },
    { name: '점심', range: '오후 12시 – 2시', icon: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4' },
    { name: '오후', range: '오후 2시 – 6시', icon: 'M4 18h16M6 14a6 6 0 0 1 12 0M12 4v2M4.9 7.9l1.4 1.4M19.1 7.9l-1.4 1.4M8 21h8' },
    { name: '밤', range: '오후 6시 – 자정', icon: 'M19 14.5A7 7 0 1 1 9.5 5a5.5 5.5 0 0 0 9.5 9.5z' }
  ];
  // 예전 시간대 이름(아침·저녁)은 새 이름으로 읽어요
  const OLD_SLOT = { 아침: '오전', 저녁: '밤' };
  const slotOf = (x) => { const v = OLD_SLOT[x.slot] || x.slot; return SLOTS.some((s) => s.name === v) ? v : '오전'; };
  const MOODS = [['최고', '#F2C14E'], ['좋음', '#7CC6A4'], ['보통', '#C9C2B8'], ['지침', '#9DB7D5'], ['우울', '#A9A0C8']];
  // 대한민국 공휴일 (우주항공청 월력요항·한국천문연구원 자료, 2026-12-19 확인)
  const HOLIDAYS = {
    '2026-01-01': '신정', '2026-02-16': '설날', '2026-02-17': '설날', '2026-02-18': '설날', '2026-03-01': '삼일절', '2026-03-02': '대체공휴일',
    '2026-05-01': '노동절', '2026-05-05': '어린이날', '2026-05-24': '부처님오신날', '2026-05-25': '대체공휴일', '2026-06-03': '지방선거', '2026-06-06': '현충일',
    '2026-07-17': '제헌절', '2026-08-15': '광복절', '2026-08-17': '대체공휴일', '2026-09-24': '추석', '2026-09-25': '추석', '2026-09-26': '추석',
    '2026-10-03': '개천절', '2026-10-05': '대체공휴일', '2026-10-09': '한글날', '2026-12-25': '크리스마스',
    '2027-01-01': '신정', '2027-02-06': '설날', '2027-02-07': '설날', '2027-02-08': '설날', '2027-02-09': '대체공휴일', '2027-03-01': '삼일절',
    '2027-05-01': '노동절', '2027-05-03': '대체공휴일', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-06-06': '현충일',
    '2027-07-17': '제헌절', '2027-07-19': '대체공휴일', '2027-08-15': '광복절', '2027-08-16': '대체공휴일', '2027-09-14': '추석', '2027-09-15': '추석', '2027-09-16': '추석',
    '2027-10-03': '개천절', '2027-10-04': '대체공휴일', '2027-10-09': '한글날', '2027-10-11': '대체공휴일', '2027-12-25': '크리스마스', '2027-12-27': '대체공휴일'
  };
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const KEY = 'naeharu:v1';
  // 이 기기에만 두는 설정 (알림 권한·날씨 지역은 기기마다 달라요)
  const PREF_KEY = 'lune:prefs';
  const SEOUL = { name: '서울', lat: 37.5665, lon: 126.978 };
  const prefs = (() => { try { return Object.assign({ notify: false, lead: 10, wx: SEOUL, wxOff: false }, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) { return { notify: false, lead: 10, wx: SEOUL, wxOff: false }; } })();
  const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { /* 저장 공간 부족 */ } };

  // ---------- 저장 ----------
  const blank = () => ({ categories: DEFAULT_CATS.map((c) => Object.assign({}, c)), todoCats: DEFAULT_TCATS.map((c) => Object.assign({}, c)), events: [], todos: [], bag: [], bagDays: {}, bagDone: {}, routines: [], routineLog: {}, diary: {}, deleted: {} });
  let db = load();
  setTimeout(() => remember(db), 0);
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); const v = d ? Object.assign(blank(), d) : blank(); if (!Array.isArray(v.categories) || !v.categories.length) v.categories = blank().categories; if (d && !(Array.isArray(d.todoCats) && d.todoCats.length)) delete v.todoCats; splitCats(v); unseed(v); migrateBag(v); return v; }
    catch (e) { return blank(); }
  }
  // 가방 속은 날마다 따로예요. 예전에 날짜 없이 쓰던 목록은 오늘 목록으로 옮겨요
  function migrateBag(v) {
    if (!v.bagDays || typeof v.bagDays !== 'object') v.bagDays = {};
    const old = Array.isArray(v.bag) ? v.bag.filter((b) => b && !(v.deleted || {})[b.id]) : [];
    if (old.length) {
      const t = new Date(); const d = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); const cur = v.bagDays[d] || [];
      const ids = new Set(Object.values(v.bagDays).flat().map((b) => b.id));
      v.bagDays[d] = cur.concat(old.filter((b) => !ids.has(b.id)));
    }
    v.bag = [];
  }
  const dayBag = (d) => db.bagDays[d] || [];
  // 예전 기록: 일정·할 일 카테고리가 한데 있었으면 할 일이 쓰는 것만 따로 떼어요
  function splitCats(v) {
    if (Array.isArray(v.todoCats) && v.todoCats.length) return;
    const byName = new Map((v.categories || []).map((c) => [c.name, c]));
    const used = [...new Set((v.todos || []).map((x) => x.cat || '기본'))];
    v.todoCats = used.length ? used.map((n) => ({ name: n, color: (byName.get(n) || {}).color || '#7A7D92' })) : DEFAULT_TCATS.map((c) => Object.assign({}, c));
    const keep = new Set([...(v.events || []), ...(v.routines || [])].map((x) => x.cat).concat(DEFAULT_CATS.map((c) => c.name)));
    const left = (v.categories || []).filter((c) => keep.has(c.name) || !used.includes(c.name));
    if (left.length) v.categories = left;
    v.catRev = Date.now();
  }
  // 고친 항목에 고친 시각(u)을 찍어요. 두 기기에서 같은 걸 고치면 나중에 고친 쪽이 남아요.
  const seen = new Map();
  const sig = (x) => { const c = Object.assign({}, x); delete c.u; return JSON.stringify(c); };
  function remember(v) {
    seen.clear();
    for (const k of ['events', 'todos', 'routines']) (v[k] || []).forEach((x) => x && seen.set(k + ':' + x.id, sig(x)));
    for (const [d, e] of Object.entries(v.diary || {})) if (e) seen.set('d:' + d, sig(e));
  }
  function stamp() {
    const now = Date.now();
    for (const k of ['events', 'todos', 'routines']) (db[k] || []).forEach((x) => { if (!x) return; const key = k + ':' + x.id; const sg = sig(x); if (seen.get(key) !== sg) { x.u = now; seen.set(key, sg); } });
    for (const [d, e] of Object.entries(db.diary || {})) { if (!e) continue; const sg = sig(e); if (seen.get('d:' + d) !== sg) { e.u = now; seen.set('d:' + d, sg); } }
  }
  function save(notify = true) { if (notify) stamp(); try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { alert('저장 공간이 부족하여 저장하지 못했습니다.'); } if (notify) window.dispatchEvent(new CustomEvent('lune-saved')); }
  const tomb = (id) => { db.deleted[id] = Date.now(); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- 날짜 ----------
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => ymd(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const rel = (s) => (s === today() ? '오늘' : s === addDays(today(), -1) ? '어제' : s === addDays(today(), 1) ? '내일' : '');
  const shortDate = (s) => { const d = parse(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; };
  const label = (s) => { const d = parse(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일'; };
  const weekStart = (s) => { const d = parse(s); const off = (d.getDay() + 6) % 7; d.setDate(d.getDate() - off); return ymd(d); };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const REP_ICO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l3 3-3 3"/><path d="M4 12V10a4 4 0 0 1 4-4h12"/><path d="M7 21l-3-3 3-3"/><path d="M20 12v2a4 4 0 0 1-4 4H4"/></svg>';
  const cn = (n) => String(n == null ? '' : n).replace(/\s*([/·])\s*/g, '$1');
  const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const PEN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';

  // ---------- 화면 상태 ----------
  const ui = { picked: today(), calMonth: today().slice(0, 7), calDay: today(), calSel: [], todoView: '날짜별', todoDay: today(), todoWeek: '', todoMonth: today().slice(0, 7), diaryDay: today(), homeTodo: '오늘', loginMode: '로그인', tlDay: today(), tlView: '하루' };
  let tlJump = true;
  const app = document.getElementById('app');
  const fab = document.getElementById('fab');
  const tab = () => (location.hash.replace('#', '') || 'today');

  // 며칠짜리 일정은 date부터 endDate까지 날마다 보여요
  const evEnd = (e) => (e.endDate && e.endDate > e.date ? e.endDate : e.date);
  const isMulti = (e) => evEnd(e) !== e.date;
  // 반복: 매일·매주(요일)·매달·매년, 끝나는 날, 날짜별 건너뛰기
  const REP = [['', '없음'], ['daily', '매일'], ['weekly', '매주'], ['monthly', '매달'], ['yearly', '매년']];
  const isRep = (o) => !!(o && o.repeat && o.repeat.type);
  const repDays = (o) => (o.repeat.days && o.repeat.days.length ? o.repeat.days : [parse(o.date).getDay()]);
  function occursOn(o, d) {
    if (!isRep(o) || !o.date || d < o.date) return false;
    const r = o.repeat;
    if ((r.until && d > r.until) || (o.skip || []).includes(d)) return false;
    if (r.type === 'daily') return true;
    if (r.type === 'weekly') return repDays(o).includes(parse(d).getDay());
    if (r.type === 'monthly') return d.slice(8) === o.date.slice(8);
    if (r.type === 'yearly') return d.slice(5) === o.date.slice(5);
    return false;
  }
  function repText(o) {
    if (!isRep(o)) return '';
    const r = o.repeat, d = parse(o.date);
    const t = r.type === 'daily' ? '매일' : r.type === 'weekly' ? '매주 ' + [...repDays(o)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((x) => WD[x]).join('·') : r.type === 'monthly' ? '매달 ' + d.getDate() + '일' : '매년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    return t + (r.until ? ' · ' + md(r.until) + '까지' : '');
  }
  // a부터 b까지 걸치는 일정 (반복 일정은 날짜마다 하나씩 만들어요)
  function evInRange(a, b) {
    const out = [];
    for (const e of db.events) {
      if (!isRep(e)) { if (e.date <= b && evEnd(e) >= a) out.push(e); continue; }
      const len = Math.round((parse(evEnd(e)) - parse(e.date)) / 86400000);
      for (let s = addDays(a, -len), i = 0; s <= b && i < 800; s = addDays(s, 1), i++) {
        if (occursOn(e, s)) out.push(Object.assign({}, e, { date: s, endDate: len ? addDays(s, len) : '', _occ: s }));
      }
    }
    return out;
  }
  const eventsOn = (date) => evInRange(date, date).sort((a, b) => (isMulti(b) - isMulti(a)) || (a.start || '').localeCompare(b.start || ''));
  const spanText = (e) => { const a = parse(e.date), b = parse(evEnd(e)); return (a.getMonth() + 1) + '월 ' + a.getDate() + '일 – ' + (a.getMonth() === b.getMonth() ? '' : (b.getMonth() + 1) + '월 ') + b.getDate() + '일'; };

  // 날짜를 누르면 달력이 떠서 다른 날로 갈 수 있어요
  const CAL_ICO = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';
  function dateJump(key, d, cls, noToday) {
    return `<span class="date-jump ${cls}"><span class="date-jump-text">${esc(label(d))}${rel(d) && !noToday ? ' · ' + rel(d) : ''}${CAL_ICO}</span><input type="date" data-jump="${key}" value="${d}" aria-label="날짜 고르기, 지금 ${esc(label(d))}"></span>`;
  }

  // ---------- 오늘 ----------
  function viewToday() {
    const t = today();
    const sel = ui.picked;
    if (!ui.weekOf) ui.weekOf = sel;
    const ws = weekStart(ui.weekOf);
    const days = [...Array(7)].map((_, i) => addDays(ws, i));
    const evs = eventsOn(sel);
    const bagDone = db.bagDone[sel] || {};
    const bagList = dayBag(sel);
    const packed = bagList.filter((b) => bagDone[b.id]).length;
    return `
      <header class="head">
        <div>${dateJump('picked', sel, 'head-date', true)}<h1>${rel(sel) || shortDate(sel)}</h1></div>
        <div class="head-actions">${sel !== t ? '<button class="btn ghost back-today" data-act="pick" data-date="' + t + '">오늘로</button>' : ''}<a class="icon-btn" href="#search" aria-label="검색"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></a><a class="icon-btn" href="#settings" aria-label="설정"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></a></div>
      </header>
      <div class="week-nav">
      <button class="icon-btn week-step" data-act="week" data-step="-1" aria-label="지난주"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="week" id="week-strip">
        ${days.map((d) => {
          const evd = eventsOn(d); const more = evd.length > 3;
          return `<button class="day ${HOLIDAYS[d] ? 'hol-day' : ''}" data-act="pick" data-date="${d}" aria-pressed="${d === sel}" aria-label="${esc(label(d))}${HOLIDAYS[d] ? ', ' + HOLIDAYS[d] : ''}">
            <small>${WD[parse(d).getDay()]}</small><b>${parse(d).getDate()}</b>
            <span class="day-dots" aria-hidden="true">${evd.length ? evd.slice(0, more ? 2 : 3).map((e) => `<span class="dot c-${catKey(e.cat)}"></span>`).join('') + (more ? '<span class="dot-more">+</span>' : '') : '<span class="dot" style="background:transparent"></span>'}</span></button>`;
        }).join('')}
      </div>
      <button class="icon-btn week-step" data-act="week" data-step="1" aria-label="다음 주"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      ${days.includes(sel) ? '' : `<p class="week-range">${esc(shortDate(ws))} – ${esc(shortDate(addDays(ws, 6)))}</p>`}
      <div id="wx-slot">${wxHtml(sel)}</div>
      <section class="card section">
        <div class="row"><div class="bag-title"><h2>준비물</h2>${bagList.length ? `<span class="muted">${packed}/${bagList.length} 완료</span>` : ''}</div>${bagList.length ? '<button class="link-btn" data-act="bag-manage">목록 편집</button>' : ''}</div>
        <div class="bag">
          ${bagList.map((b) => `<button class="bag-item" data-act="bag" data-id="${b.id}" aria-pressed="${!!bagDone[b.id]}">${bagDone[b.id] ? CHECK : ''}${esc(b.name)}</button>`).join('')}
          <button class="bag-item bag-add" data-act="bag-new">+ 추가</button>
        </div>
      </section>
      <section class="section">
        <div class="row"><h2>${rel(sel) ? rel(sel) + ' 일정' : esc(shortDate(sel)) + ' 일정'}</h2><a class="link-btn" href="#calendar">캘린더에서 보기</a></div>
        ${HOLIDAYS[sel] ? `<p class="hol-line">${esc(HOLIDAYS[sel])}</p>` : ''}
        ${evs.length ? evs.map(eventCard).join('') : '<p class="empty">등록된 일정이 없습니다.</p>'}
      </section>
      ${homeTodos()}`;
  }
  // 홈 할 일: 한 카드에서 오늘 / 이번 주 / 이번 달 전환
  function homeTodos() {
    const t = today();
    const sets = {
      '오늘': dayTodos(t),
      '이번 주': tOrder(db.todos.filter((x) => x.period === 'week' && x.pk === weekStart(t))),
      '이번 달': tOrder(db.todos.filter((x) => x.period === 'month' && x.pk === t.slice(0, 7))),
    };
    const cur = sets[ui.homeTodo] ? ui.homeTodo : '오늘';
    const its = sets[cur];
    const cnt = (xs) => xs.filter((x) => x.done).length + '/' + xs.length;
    return `<section class="card section home-todo">
        <div class="row"><h2>할 일</h2><button class="link-btn" data-act="home-todo-all">전체 보기</button></div>
        <div class="seg home-seg">${Object.keys(sets).map((k) => `<button data-act="home-todo" data-r="${k}" aria-pressed="${k === cur}"><span>${k}</span><small>${cnt(sets[k])}</small></button>`).join('')}</div>
        <div class="home-todo-list">${its.length ? its.map((x) => todoRow(x, cur === '오늘' ? t : '', true)).join('') : '<p class="muted home-none">등록된 항목이 없습니다.</p>'}</div>
      </section>`;
  }
  function eventCard(e) {
    return `<div class="event" role="button" tabindex="0" data-act="event-edit" data-id="${e.id}" data-occ="${e._occ || ''}">
      <div class="time"><b>${esc(isMulti(e) ? '여러 날' : e.start || '종일')}</b><span>${esc(isMulti(e) ? '' : e.end || '')}</span></div>
      <div class="bar"></div>
      <div class="body"><div class="title">${esc(e.title)}</div>${memoLine(e.memo, '', 'e:' + e.id)}
        <div class="meta"><span class="chip c-${catKey(e.cat)}">${esc(cn(e.cat))}</span>${isMulti(e) ? `<span>${esc(spanText(e))}</span>` : ''}${isRep(e) ? `<span>${esc(repText(e))}</span>` : ''}${e.place ? `<span>${esc(e.place)}</span>` : ''}</div></div>
    </div>`;
  }

  // ---------- 캘린더 ----------
  function viewCalendar() {
    const [y, m] = ui.calMonth.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const daysIn = new Date(y, m, 0).getDate();
    const lead = first.getDay();
    const rows = Math.ceil((lead + daysIn) / 7);
    const t = today();
    const pass = (e) => !ui.calSel.length || ui.calSel.includes(e.cat);
    let cells = '';
    // 며칠짜리 일정은 주마다 줄(최대 2줄)을 정해서 이어진 막대로 그려요
    const dayOf = (i) => { const x = new Date(y, m - 1, i - lead + 1); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
    const multi = evInRange(dayOf(0), dayOf(rows * 7 - 1)).filter((e) => isMulti(e) && pass(e)).sort((a, b) => a.date.localeCompare(b.date) || evEnd(b).localeCompare(evEnd(a)));
    const lanes = [];
    for (let r = 0; r < rows; r++) {
      const ws = dayOf(r * 7), we = dayOf(r * 7 + 6);
      const row = [[], []];
      for (const e of multi) {
        if (e.date > we || evEnd(e) < ws) continue;
        const k = row.findIndex((ln) => !ln.some((o) => !(evEnd(o) < e.date || o.date > evEnd(e))));
        if (k >= 0) row[k].push(e);
      }
      lanes.push(row);
    }
    for (let i = 0; i < rows * 7; i++) {
      const n = i - lead + 1;
      if (n < 1 || n > daysIn) { cells += '<span></span>'; continue; }
      const d = y + '-' + pad(m) + '-' + pad(n);
      const singles = eventsOn(d).filter((e) => pass(e) && !isMulti(e)); const dots = singles.slice(0, singles.length > 3 ? 2 : 3).map((e) => `<span class="dot c-${catKey(e.cat)}"></span>`).join('') + (singles.length > 3 ? '<span class="dot-more">+</span>' : '');
      const col = i % 7;
      const bars = lanes[Math.floor(i / 7)].filter((ln) => ln.length).map((ln) => {
        const e = ln.find((o) => o.date <= d && evEnd(o) >= d);
        if (!e) return '<span class="span-bar empty"></span>';
        const st = e.date === d || col === 0 || n === 1, en = evEnd(e) === d || col === 6 || n === daysIn;
        return `<span class="span-bar c-${catKey(e.cat)} ${st ? 'st' : ''} ${en ? 'en' : ''}">${st ? esc(e.title) : ''}</span>`;
      }).join('');
      const hol = HOLIDAYS[d];
      cells += `<button class="cell ${col === 0 || hol ? 'sun' : col === 6 ? 'sat' : ''} ${d === t ? 'today' : ''}" data-act="cal-day" data-date="${d}" aria-pressed="${d === ui.calDay}" aria-label="${esc(label(d))}${hol ? ', ' + hol : ''}"><span class="num">${n}</span><span class="spans">${bars}</span>${hol ? `<span class="hol">${hol === '대체공휴일' ? '대체' : esc(hol)}</span>` : ''}<span class="dots">${dots}</span></button>`;
    }
    const list = eventsOn(ui.calDay).filter(pass);
    return `
      <header class="head">
        <div><p>${y}</p><h1>${m}월</h1></div>
        <div class="head-actions">
          <button class="icon-btn" data-act="month" data-step="-1" aria-label="이전 달"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button class="icon-btn" data-act="month" data-step="1" aria-label="다음 달"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
        </div>
      </header>
      <div class="pills">
        ${['전체', ...cats().map((c) => c.name)].map((n) => `<button class="pill ${n === '전체' ? '' : 'c-' + catKey(n)}" data-act="cal-cat" data-cat="${esc(n)}" aria-pressed="${n === '전체' ? !ui.calSel.length : ui.calSel.includes(n)}">${n === '전체' ? '' : '<span class="dot"></span>'}${esc(cn(n))}</button>`).join('')}
      </div>
      <div class="cal">
        <div class="cal-head"><span class="sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="sat">토</span></div>
        <div class="cal-grid">${cells}</div>
      </div>
      <section class="section">
        <h2>${esc(label(ui.calDay))}${rel(ui.calDay) ? ' · ' + rel(ui.calDay) : ''}</h2>
        ${HOLIDAYS[ui.calDay] ? `<p class="hol-line">${esc(HOLIDAYS[ui.calDay])}</p>` : ''}
        ${list.length ? list.map((e) => `<button class="mini" data-act="event-edit" data-id="${e.id}" data-occ="${e._occ || ''}"><span class="dot c-${catKey(e.cat)}"></span><span class="t">${esc(isMulti(e) ? spanText(e) : e.start ? e.start + (e.end ? ' – ' + e.end : '') : '종일')}</span><span class="n">${esc(e.title)}</span><span class="chip c-${catKey(e.cat)}">${esc(cn(e.cat))}</span></button>`).join('') : '<p class="empty">등록된 일정이 없습니다.</p>'}
      </section>`;
  }

  // ---------- 투두 ----------
  const md = (d) => { const x = parse(d); return (x.getMonth() + 1) + '/' + x.getDate(); };
  // 주간·월간 할 일: period 'week' (pk = 그 주 월요일) / 'month' (pk = YYYY-MM)
  const isPer = (x) => x.period === 'week' || x.period === 'month';
  const weekText = (ws) => md(ws) + '–' + md(addDays(ws, 6));
  const monthText = (m) => m.slice(0, 4) + '년 ' + Number(m.slice(5, 7)) + '월';
  const perText = (x) => (x.period === 'week' ? '주간 · ' + weekText(x.pk) : '월간 · ' + monthText(x.pk));
  const addMonths = (m, n) => { const d = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const todoDay = (x) => x.date || x.due || '';
  const onDay = (x, d) => !isRep(x) && (x.date === d || (!x.date && x.due === d));
  const overdue = (x) => !x.done && !x.rep && !isRep(x) && todoDay(x) && todoDay(x) < today();
  // 반복 할 일은 날마다 따로 끝낸 표시를 해요 (doneOn)
  const todoOcc = (x, d) => Object.assign({}, x, { date: d, due: '', done: !!(x.doneOn || {})[d], _occ: d });
  const repTodosOn = (d) => db.todos.filter((x) => occursOn(x, d)).map((x) => todoOcc(x, d));
  function todoMeta(x, d) {
    const bits = [];
    if (overdue(x) && todoDay(x) !== d) bits.push(`<span style="color:var(--sun)">${md(todoDay(x))}부터 밀림</span>`);
    else if (x.date && d && x.date !== d) bits.push(md(x.date));
    if (x.due && !x.date && !isRep(x)) { const n = diffDays(today(), x.due); bits.push(n < 0 ? (x.done ? '마감 ' + md(x.due) : '<span style="color:var(--sun)">마감 ' + md(x.due) + ' 지남</span>') : n === 0 ? '<b class="dday">오늘 마감</b>' : '<b class="dday">D-' + n + '</b> 마감 ' + md(x.due)); }
    else if (x.due && x.due !== x.date) bits.push((x.due < today() && !x.done ? '<span style="color:var(--sun)">마감 ' + md(x.due) + ' 지남</span>' : '마감 ' + md(x.due)));
    if (x.time) bits.push(esc(x.time));
    if (isRep(x)) bits.push(esc(repText(x)));
    if (isPer(x) && x.done && x.doneAt) bits.push(md(x.doneAt) + ' 완료');
    return bits.length ? `<span class="todo-meta">${bits.join(' · ')}</span>` : '';
  }
  // 작은 할 일: 반복 할 일은 날마다 따로 체크해요 (subOn)
  const subs = (x) => (Array.isArray(x.subs) ? x.subs : []);
  const subDone = (x, sb) => (x._occ ? !!((x.subOn || {})[x._occ] || {})[sb.id] : !!sb.done);
  const URL_RE = /(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi;
  const linkify = (t) => String(t).split(URL_RE).map((part, i) => {
    if (i % 2 === 0) return esc(part);
    const m = part.match(/^(.*?)([).,!?;:'"’”」』]*)$/); const u = m[1], tail = m[2];
    const href = /^www\./i.test(u) ? 'https://' + u : u;
    return `<a class="memo-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>${esc(tail)}`;
  }).join('');
  const memoOpen = new Set();
  const memoLine = (m, attrs, key) => {
    if (!m || !String(m).trim()) return '';
    const open = key && memoOpen.has(key);
    return `<div class="memo-line${open ? ' open' : ''}"${attrs ? ' ' + attrs : ''}${key ? ` data-mkey="${esc(key)}"` : ''}><div class="memo-txt">${linkify(String(m).trim())}</div>${key ? `<button type="button" class="memo-more" data-act="memo-toggle" aria-expanded="${!!open}" hidden>${open ? '접기' : '펼치기'}</button>` : ''}</div>`;
  };
  const fitMemos = (root) => (root || document).querySelectorAll('.memo-line[data-mkey]').forEach((box) => {
    const txt = box.querySelector('.memo-txt'), btn = box.querySelector('.memo-more'); if (!txt || !btn) return;
    const lh = parseFloat(getComputedStyle(txt).lineHeight) || 19;
    btn.hidden = !(txt.scrollHeight > lh * 2 + 2);
  });
  function todoRow(x, d, compact) {
    const ss = subs(x); const n = ss.filter((sb) => subDone(x, sb)).length;
    const list = ss.length && !compact ? `<div class="subs">${ss.map((sb) => { const on = subDone(x, sb); return `<button class="sub ${on ? 'on' : ''}" data-act="sub-toggle" data-id="${x.id}" data-sid="${sb.id}" data-occ="${x._occ || ''}" aria-pressed="${on}"><span class="sub-box">${on ? CHECK : ''}</span><span class="sub-t">${esc(sb.title)}</span></button>`; }).join('')}</div>` : '';
    return `<div class="todo-wrap todo-row ${x.done ? 'done' : ''}" data-tid="${x.id}"><button class="todo-tick" data-act="todo-toggle" data-id="${x.id}" data-occ="${x._occ || ''}" aria-pressed="${!!x.done}" aria-label="${esc(x.title)} ${x.done ? '완료 취소' : '완료'}"><span class="check">${CHECK}</span></button><div class="todo-main"><button class="txt" data-act="todo-edit" data-id="${x.id}" data-occ="${x._occ || ''}"><span class="tt">${esc(x.title)}</span>${ss.length && compact ? `<span class="sub-count">${n}/${ss.length}</span>` : ''}${todoMeta(x, d)}</button>${memoLine(x.memo, `data-act="todo-edit" data-id="${x.id}" data-occ="${x._occ || ''}"`, 't:' + x.id)}${list}</div>${x.cat ? `<span class="chip todo-cat c-${tcatKey(x.cat)}">${esc(catLabel(x.cat))}</span>` : ''}</div>`;
  }
  // 할 일 순서: 끌어서 정한 순서(ord)가 먼저, 아니면 카테고리 순서 → 추가한 순서 (새 할 일은 아래)
  function tOrder(list) {
    const ci = (x) => { const i = tcats().findIndex((c) => c.name === x.cat); return i < 0 ? 999 : i; };
    const pos = new Map(db.todos.map((x, i) => [x.id, i]));
    return list.sort((a, b) => {
      const ao = typeof a.ord === 'number', bo = typeof b.ord === 'number';
      if (ao && bo) return a.ord - b.ord;
      if (ao !== bo) return ao ? -1 : 1;
      return (ci(a) - ci(b)) || ((pos.get(a.id) ?? 0) - (pos.get(b.id) ?? 0));
    });
  }
  const leftText = (xs) => { const n = xs.filter((x) => !x.done).length; return xs.length ? (n ? n + '개 남음' : '모두 완료') : ''; };
  function dayTodos(d) {
    const list = db.todos.filter((x) => onDay(x, d)).concat(repTodosOn(d));
    if (d === today()) db.todos.forEach((x) => { if ((overdue(x) || (!isRep(x) && !x.date && x.due && x.due > d && !x.done)) && !list.includes(x)) list.push(x); });
    return tOrder(list);
  }
  function viewTodo() {
    const d = ui.todoDay;
    const items = dayTodos(d);
    const navBtns = (act, mid, back) => `<div class="day-nav">
        <button class="icon-btn" data-act="${act}" data-step="-1" aria-label="이전"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="day-label per-label">${mid}</div>
        <button class="icon-btn" data-act="${act}" data-step="1" aria-label="다음"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>${back ? `<button class="link-btn back-today" data-act="${act}" data-step="0">${back}</button>` : ''}`;
    const perCard = (title, period, pk) => {
      const its = tOrder(db.todos.filter((x) => x.period === period && x.pk === pk));
      return `<div class="card slot"><div class="row" style="margin-bottom:4px"><h2>${title}</h2><span class="muted">${its.length ? its.filter((x) => x.done).length + '/' + its.length : ''}</span></div>
        ${its.length ? its.map((x) => todoRow(x, '')).join('') : '<p class="muted" style="margin:4px 0">등록된 항목이 없습니다.</p>'}
        <button class="q-add" data-act="todo-new" data-period="${period}" data-pk="${pk}">+ 추가</button></div>`;
    };
    const dayOnly = (k) => tOrder(db.todos.filter((x) => onDay(x, k)).concat(repTodosOn(k)));
    let body; let nav = '';
    if (ui.todoView === '주간') {
      const ws = ui.todoWeek || weekStart(today()); const cur = weekStart(today());
      nav = navBtns('todo-week', weekText(ws) + (ws === cur ? ' · 이번 주' : ''), ws === cur ? '' : '이번 주로 이동');
      body = `<div class="section">${perCard('주간 할 일', 'week', ws)}
        <div class="card slot"><div class="row" style="margin-bottom:4px"><h2>요일별</h2></div>
        ${[0, 1, 2, 3, 4, 5, 6].map((i) => { const k = addDays(ws, i); const its = dayOnly(k); return `<div class="wk-day${k === today() ? ' is-today' : ''}"><span class="wk-d">${WD[parse(k).getDay()]} ${parse(k).getDate()}</span><div class="wk-list">${its.length ? its.map((x) => todoRow(x, k, true)).join('') : '<span class="muted wk-none">없음</span>'}</div></div>`; }).join('')}
        </div></div>`;
    } else if (ui.todoView === '월간') {
      const m = ui.todoMonth; const cur = today().slice(0, 7);
      nav = navBtns('todo-month', monthText(m) + (m === cur ? ' · 이번 달' : ''), m === cur ? '' : '이번 달로 이동');
      const first = m + '-01'; const weeks = [];
      for (let w = weekStart(first); w.slice(0, 7) <= m; w = addDays(w, 7)) weeks.push(w);
      body = `<div class="section">${perCard('월간 할 일', 'month', m)}
        <div class="card slot"><div class="row" style="margin-bottom:4px"><h2>주차별</h2></div>
        ${weeks.map((w) => { const its = tOrder(db.todos.filter((x) => x.period === 'week' && x.pk === w)); return `<div class="wk-day"><span class="wk-d wide">${weekText(w)}</span><div class="wk-list">${its.length ? its.map((x) => todoRow(x, '', true)).join('') : '<span class="muted wk-none">없음</span>'}</div></div>`; }).join('')}
        </div></div>`;
    }
    else {
      const t = today();
      const late = tOrder(db.todos.filter(overdue));
      const dated = db.todos.filter((x) => !isRep(x) && todoDay(x) && todoDay(x) >= t);
      const days = [...new Set(dated.map(todoDay))].sort();
      const none = tOrder(db.todos.filter((x) => !isRep(x) && !isPer(x) && !todoDay(x) && !x.done));
      const reps = db.todos.filter((x) => isRep(x) && !isPer(x));
      const group = (title, its, day) => its.length ? `<div class="card slot"><div class="row" style="margin-bottom:4px">${day ? `<button class="grp-add" data-act="todo-new" data-date="${day}" aria-label="${esc(title)}에 할 일 추가"><b>${title}</b><span class="grp-plus" aria-hidden="true">+</span></button>` : `<b style="font-size:15px">${title}</b>`}<span class="muted">${leftText(its)}</span></div>${its.map((x) => todoRow(x, '')).join('')}</div>` : '';
      body = `<div class="section">
        ${group('밀린 할 일', late)}
        ${days.map((k) => group(label(k), tOrder(dated.filter((x) => todoDay(x) === k)), k)).join('')}
        ${group('날짜 없음', none)}
        ${reps.length ? `<div class="card slot"><div class="row" style="margin-bottom:4px"><b style="font-size:15px">반복하는 할 일</b><span class="muted">${reps.length}개</span></div>${reps.map((x) => `<div class="todo-wrap todo-row"><span class="rep-ico" aria-hidden="true">${REP_ICO}</span><button class="txt" data-act="todo-edit" data-id="${x.id}">${esc(x.title)}<span class="todo-meta">${esc(repText(x))}</span></button></div>`).join('')}</div>` : ''}
        ${late.length || days.length || none.length || reps.length ? '' : '<p class="empty">등록된 할 일이 없습니다.</p>'}
      </div>`;
    }
    return `
      <header class="head"><div><h1>할 일</h1></div></header>
      <div class="seg" style="grid-template-columns:repeat(3, minmax(0, 1fr))">${['날짜별', '주간', '월간'].map((n) => `<button data-act="todo-view" data-view="${n}" aria-pressed="${ui.todoView === n}">${n}</button>`).join('')}</div>
      ${nav}
      ${body}`;
  }

  // ---------- 루틴 ----------
  const FREQ_DEFAULT = { type: 'daily', days: [], n: 2 };
  const freqOf = (r) => Object.assign({}, FREQ_DEFAULT, r.freq || {});
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  function dueOn(r, d) {
    const f = freqOf(r);
    if (r.start && d < r.start) return false;
    if (f.type === 'days') return f.days.includes(parse(d).getDay());
    if (f.type === 'interval') return diffDays(r.start || d, d) % Math.max(1, f.n) === 0;
    return true; // 매일, 주 n회, 달 n회는 아무 날이나 할 수 있어요
  }
  function freqText(r) {
    const f = freqOf(r);
    if (f.type === 'days') return f.days.length ? [...f.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((x) => WD[x]).join('·') : '요일 선택';
    if (f.type === 'interval') return f.n + '일마다';
    if (f.type === 'week') return '주 ' + f.n + '회';
    if (f.type === 'month') return '한 달에 ' + f.n + '회';
    return '매일';
  }
  const doneOn = (r, d) => !!(db.routineLog[d] || {})[r.id];
  function routineList() {
    const t = today(); const ws = weekStart(t);
    const days = [...Array(7)].map((_, i) => addDays(ws, i));
    const passed = days.filter((d) => d <= t);
    let done = 0, total = 0;
    db.routines.forEach((r) => {
      const f = freqOf(r);
      if (f.type === 'week') { total += f.n; done += Math.min(f.n, days.filter((d) => doneOn(r, d)).length); }
      else if (f.type === 'month') { const m = t.slice(0, 7); const cnt = Object.keys(db.routineLog).filter((d) => d.startsWith(m) && doneOn(r, d)).length; total += f.n; done += Math.min(f.n, cnt); }
      else passed.forEach((d) => { if (dueOn(r, d)) { total++; if (doneOn(r, d)) done++; } });
    });
    const ratio = total ? done / total : 0;
    const c = 2 * Math.PI * 38;
    const dueToday = db.routines.filter((r) => dueOn(r, t));
    const todayDone = dueToday.filter((r) => doneOn(r, t)).length;
    const progress = (r) => {
      const f = freqOf(r);
      if (f.type === 'week') return ' · 이번 주 ' + days.filter((d) => doneOn(r, d)).length + '/' + f.n;
      if (f.type === 'month') { const m = t.slice(0, 7); return ' · 이번 달 ' + Object.keys(db.routineLog).filter((d) => d.startsWith(m) && doneOn(r, d)).length + '/' + f.n; }
      return '';
    };
    return `
      <div class="card ring-card">
        <div class="ring"><svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label="이번 주 달성률 ${Math.round(ratio * 100)}퍼센트"><circle cx="44" cy="44" r="38" fill="none" stroke="var(--soft)" stroke-width="8"/>${ratio > 0 ? `<circle cx="44" cy="44" r="38" fill="none" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(c * ratio).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 44 44)"/>` : ''}</svg><b>${Math.round(ratio * 100)}%</b></div>
        <div><div style="font-size:15px;font-weight:700">이번 주 달성률</div><div class="muted" style="line-height:1.5">오늘 루틴 ${dueToday.length}개 중 ${todayDone}개 완료</div></div>
      </div>
      <section class="section">
        <div class="row"><h2>루틴</h2></div>
        ${db.routines.length ? db.routines.map((r) => {
          const on = doneOn(r, t); const due = dueOn(r, t);
          return `<div class="card routine c-${catKey(r.cat)}">
            <div class="routine-top"><button class="name" data-act="routine-edit" data-id="${r.id}"><b>${esc(r.name)}</b><span>${esc(freqText(r) + (r.tStart ? ' · ' + r.tStart + (r.tEnd ? '–' + r.tEnd : '') : '') + progress(r) + (r.when ? ' · ' + r.when : ''))}</span></button>
            <button class="tick" data-act="routine-tick" data-id="${r.id}" aria-pressed="${on}" aria-label="${esc(r.name)} 오늘 완료"${due || on ? '' : ' style="opacity:.45"'}>${CHECK.replace('width="14" height="14"', 'width="18" height="18"')}</button></div>
            <div class="week-dots">${days.map((d) => `<div><i class="${doneOn(r, d) ? 'on' : ''} ${d === t ? 'today' : ''} ${d > t ? 'future' : ''} ${dueOn(r, d) ? '' : 'rest'}"></i>${WD[parse(d).getDay()]}</div>`).join('')}</div>
          </div>`;
        }).join('') : '<p class="empty">등록된 루틴이 없습니다.</p>'}
      </section>`;
  }

  // ---------- 타임라인 (시간표) ----------
  const hm = (t) => (/^\d{2}:\d{2}$/.test(t || '') ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : null);
  const TL_PX = 48; // 1시간 높이
  function tlItems(d) {
    const out = [], untimed = [], allday = [];
    eventsOn(d).forEach((e) => {
      const s = hm(e.start);
      if (isMulti(e) || s === null) { allday.push(e); return; }
      let en = hm(e.end); if (en === null || en <= s) en = Math.min(s + 60, 1440);
      out.push({ kind: 'ev', s, e: en, o: e });
    });
    db.routines.filter((r) => dueOn(r, d)).forEach((r) => {
      const s = hm(r.tStart);
      if (s === null) { untimed.push(r); return; }
      let en = hm(r.tEnd); if (en === null || en <= s) en = Math.min(s + 30, 1440);
      out.push({ kind: 'rt', s, e: en, o: r });
    });
    out.sort((a, b) => a.s - b.s || b.e - a.e);
    // 겹치는 블록은 나란히 놓아요
    let group = [], gEnd = -1;
    const flush = () => { const cols = []; group.forEach((it) => { let c = cols.findIndex((end) => end <= it.s); if (c < 0) { c = cols.length; cols.push(0); } cols[c] = it.e; it.col = c; }); group.forEach((it) => { it.cols = cols.length; }); group = []; };
    out.forEach((it) => { if (it.s >= gEnd) { flush(); gEnd = -1; } group.push(it); gEnd = Math.max(gEnd, it.e); });
    flush();
    return { out, untimed, allday };
  }
  const tmText = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  function tlBlock(it, d) {
    const top = (it.s / 60) * TL_PX, h = Math.max(24, ((it.e - it.s) / 60) * TL_PX - 2);
    const tall = h >= 42;
    const w = 100 / it.cols, left = w * it.col;
    const pos = `top:${top.toFixed(1)}px;height:${h.toFixed(1)}px;left:calc(${left}% + 2px);width:calc(${w}% - 4px)`;
    if (it.kind === 'ev') {
      const e = it.o;
      return `<button class="tl-block c-${catKey(e.cat)}${tall ? ' tall' : ''}" style="${pos}" data-act="event-edit" data-id="${e.id}" data-occ="${e._occ || ''}"><span class="tl-t">${esc(e.title)}</span>${tall ? `<span class="tl-m">${tmText(it.s)}–${tmText(it.e)} · 일정</span>` : ''}</button>`;
    }
    const r = it.o; const on = doneOn(r, d);
    return `<div class="tl-block c-${catKey(r.cat)}${tall ? ' tall' : ''}${on ? ' done' : ''}" style="${pos}"><button class="tl-name" data-act="routine-edit" data-id="${r.id}"><span class="tl-t">${esc(r.name)}</span>${tall ? `<span class="tl-m">${tmText(it.s)}–${tmText(it.e)} · 루틴</span>` : ''}</button><button class="tl-tick" data-act="routine-tick" data-id="${r.id}" data-date="${d}" aria-pressed="${on}" aria-label="${esc(r.name)} 완료">${CHECK}</button></div>`;
  }
  function viewRoutine() {
    const d = ui.tlDay || today(); const t = today();
    const list = ui.tlView === '루틴 목록';
    const head = `<header class="head"><div>${dateJump('tlDay', d, 'head-date', true)}<h1>타임라인</h1></div>
      <div class="head-actions">${d !== t ? `<button class="btn ghost back-today" data-act="tl-day" data-step="0">오늘로</button>` : ''}<button class="icon-btn" data-act="tl-day" data-step="-1" aria-label="이전 날"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button class="icon-btn" data-act="tl-day" data-step="1" aria-label="다음 날"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></header>
      <div class="seg" style="grid-template-columns:repeat(2, minmax(0, 1fr))">${['하루', '루틴 목록'].map((n) => `<button data-act="tl-view" data-view="${n}" aria-pressed="${(list ? '루틴 목록' : '하루') === n}">${n}</button>`).join('')}</div>`;
    if (list) return head + routineList();
    const { out, untimed, allday } = tlItems(d);
    const rts = db.routines.filter((r) => dueOn(r, d)); const rdone = rts.filter((r) => doneOn(r, d)).length;
    const hours = [...Array(25)].map((_, h) => `<div class="tl-hour" style="top:${h * TL_PX}px"><span>${pad(h)}:00</span></div>`).join('');
    const nowM = new Date().getHours() * 60 + new Date().getMinutes();
    const now = d === t ? `<div class="tl-now" style="top:${(nowM / 60 * TL_PX).toFixed(1)}px" id="tl-now"><span>${tmText(nowM)}</span></div>` : '';
    const top = (allday.length || untimed.length) ? `<div class="card tl-side">
        ${allday.length ? `<div class="tl-side-row"><span class="tl-side-h">종일</span><div class="tl-chips">${allday.map((e) => `<button class="chip c-${catKey(e.cat)}" data-act="event-edit" data-id="${e.id}" data-occ="${e._occ || ''}">${esc(e.title)}</button>`).join('')}</div></div>` : ''}
        ${untimed.length ? `<div class="tl-side-row"><span class="tl-side-h">시간 미정</span><div class="tl-untimed">${untimed.map((r) => { const on = doneOn(r, d); return `<div class="tl-u c-${catKey(r.cat)}${on ? ' done' : ''}"><button class="tl-name" data-act="routine-edit" data-id="${r.id}"><span class="tl-t">${esc(r.name)}</span></button><button class="tl-tick" data-act="routine-tick" data-id="${r.id}" data-date="${d}" aria-pressed="${on}" aria-label="${esc(r.name)} 완료">${CHECK}</button></div>`; }).join('')}</div></div>` : ''}
      </div>` : '';
    return head + `<div class="row tl-sum"><span class="muted">루틴 ${rdone}/${rts.length} 완료</span></div>
      ${top}${untimed.length ? '<p class="tl-hint">루틴을 눌러 시작 시간을 정하면 시간표에 놓입니다.</p>' : ''}
      <div class="tl-scroll" id="tl-scroll"><div class="tl-grid" style="height:${24 * TL_PX}px">${hours}<div class="tl-lane">${out.map((it) => tlBlock(it, d)).join('')}</div>${now}</div></div>`;
  }
  // 시간표를 열면 지금 시각(다른 날은 첫 항목이나 07시) 근처로 내려가요
  function tlScroll() {
    const box = document.getElementById('tl-scroll'); if (!box) return;
    const d = ui.tlDay || today();
    let m = 7 * 60;
    if (d === today()) m = new Date().getHours() * 60 + new Date().getMinutes() - 60;
    else { const f = tlItems(d).out[0]; if (f) m = f.s - 30; }
    box.scrollTop = Math.max(0, m / 60 * TL_PX);
  }

  // ---------- 일기 ----------
  function viewDiary() {
    const d = ui.diaryDay;
    const e = db.diary[d] || {};
    const past = Object.keys(db.diary).filter((k) => k !== d).sort().reverse().slice(0, 10);
    const moodColor = (n) => (MOODS.find((m) => m[0] === n) || [, 'transparent'])[1];
    return `
      <header class="head"><div>${dateJump('diaryDay', d, 'head-date')}<h1>일기</h1></div>
        ${d !== today() ? '<div class="head-actions"><button class="btn ghost" data-act="diary-today">오늘로</button></div>' : ''}</header>
      <div class="section">
        <p class="muted" style="margin:0">오늘의 기분</p>
        <div class="moods">${MOODS.map(([n, col]) => `<button class="mood" data-act="mood" data-mood="${n}" aria-pressed="${e.mood === n}"><i style="background:${col}"></i>${n}</button>`).join('')}</div>
      </div>
      <form class="card diary-card" id="diary-form">
        ${e.title ? `<p class="diary-head">${esc(e.title)}</p>` : ''}
        <textarea name="body" aria-label="일기 내용" placeholder="내용 입력">${esc(e.body || '')}</textarea>
        <div class="photo-strip" id="diary-photos" data-date="${d}"></div>
        <label class="bag-item bag-add photo-add">+ 사진 추가<input type="file" accept="image/*" multiple id="photo-pick" hidden></label>
        <div class="row" style="align-items:center"><span class="muted" id="d-count">${(e.body || '').length}자</span><span class="muted" id="d-saved" aria-live="polite"></span></div>
      </form>
      <section class="section">
        <h2>지난 기록</h2>
        ${past.length ? past.map((k) => { const p = db.diary[k]; const dd = parse(k); return `<button class="past" data-act="diary-open" data-date="${k}"><div class="d"><b>${dd.getDate()}</b><span>${dd.getMonth() + 1}월 ${WD[dd.getDay()]}</span></div><div class="c"><b>${esc(p.title || (p.body || '').split('\n')[0].slice(0, 30) || '기분만 남긴 날')}</b><span>${esc((p.title ? p.body || '' : (p.body || '').split('\n').slice(1).join(' ')).slice(0, 60))}</span></div>${p.ph ? '<span class="muted" style="font-size:12px">사진 ' + p.ph + '</span>' : ''}<span class="dot" style="width:10px;height:10px;border-radius:5px;background:${moodColor(p.mood)}"></span></button>`; }).join('') : '<p class="empty">이전 기록이 없습니다.</p>'}
      </section>`;
  }

  // ---------- 로그인 · 설정 ----------
  const cloud = () => window.luneCloud || { state: 'loading' };
  function viewLogin() {
    const c = cloud();
    const err = c.error ? `<p class="login-msg err">${esc(c.error)}</p>` : '';
    if (c.state === 'verify') return `
      <header class="head"><div><p>이메일 인증</p><h1>lune</h1></div></header>
      <div class="card section login-card">
        <p class="login-mail">${esc(c.email)}</p>
        ${c.notice ? `<p class="login-msg">${esc(c.notice)}</p>` : ''}${err}
        <button class="btn primary" data-act="verify-check">인증 완료</button>
        <button class="btn ghost" data-act="verify-resend">인증 메일 다시 보내기</button>
      </div>
      <button class="link-btn" data-act="verify-other" style="align-self:center">다른 계정으로 로그인</button>`;
    const up = ui.loginMode === '회원가입';
    return `
      <header class="head"><div><p>계정</p><h1>lune</h1></div></header>
      <div class="seg" style="grid-template-columns:repeat(2, minmax(0, 1fr))">${['로그인', '회원가입'].map((n) => `<button data-act="login-mode" data-mode="${n}" aria-pressed="${(up ? '회원가입' : '로그인') === n}">${n}</button>`).join('')}</div>
      <form class="card section" id="login-form" data-mode="${up ? 'up' : 'in'}">
        <label class="field"><span>이메일</span><input type="email" name="email" autocomplete="${up ? 'email' : 'username'}" required></label>
        <label class="field"><span>비밀번호</span><input type="password" name="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="6" required></label>
        ${up ? '<label class="field"><span>비밀번호 확인</span><input type="password" name="password2" autocomplete="new-password" minlength="6" required></label>' : ''}
        ${err}
        <button class="btn primary" type="submit">${up ? '회원가입' : '로그인'}</button>
      </form>
      <button class="link-btn" data-act="skip-login" style="align-self:center">로그인 없이 사용</button>`;
  }
  function viewSettings() {
    const c = cloud();
    const acct = c.state === 'signedIn' ? `
        <div class="row"><h2>계정</h2><span class="muted">${esc(c.sync || '')}</span></div>
        <p class="muted" style="margin:0">${esc(c.email)}</p>
        <button class="btn ghost" data-act="logout">로그아웃</button>` : `
        <div class="row"><h2>계정</h2></div>
        <p class="muted" style="margin:0">로그인하지 않은 상태입니다. 기록은 이 기기에만 저장됩니다.</p>
        <button class="btn primary" data-act="go-login">로그인</button>`;
    return `
      <header class="head"><div><p>계정 · 기록 관리</p><h1>설정</h1></div></header>
      <div class="card settings">${acct}</div>
      <div class="card settings">
        <div class="row"><h2>일정 카테고리</h2><span class="muted">일정·루틴</span></div>
        <div class="bag">${cats().map((c, i) => `<button class="pill c-k${i}" data-act="cat-edit" data-kind="k" data-i="${i}"><span class="dot"></span>${esc(cn(c.name))}</button>`).join('')}<button class="bag-item bag-add" data-act="cat-new" data-kind="k">+ 추가</button></div>
        <p class="cat-hint">길게 누른 뒤 끌어서 순서 변경</p>
      </div>
      <div class="card settings">
        <div class="row"><h2>할 일 카테고리</h2><span class="muted">투두</span></div>
        <div class="bag">${tcats().map((c, i) => `<button class="pill c-t${i}" data-act="cat-edit" data-kind="t" data-i="${i}"><span class="dot"></span>${esc(cn(c.name))}</button>`).join('')}<button class="bag-item bag-add" data-act="cat-new" data-kind="t">+ 추가</button></div>
        <p class="cat-hint">길게 누른 뒤 끌어서 순서 변경</p>
      </div>
      ${notifyCard()}
      <div class="card settings">
        <div class="row"><h2>홈 날씨</h2><span class="muted">${prefs.wxOff ? '숨김' : esc(prefs.wx.name)}</span></div>
        <button class="btn ghost" data-act="wx-set">${prefs.wxOff ? '날씨 표시 · 지역 변경' : '지역 변경'}</button>
      </div>
      <div class="card settings">
        <div class="row"><h2>백업</h2></div>
        <button class="btn ghost" data-act="export">백업 파일 저장</button>
        <label class="btn ghost" style="display:flex;align-items:center;justify-content:center">백업 파일 불러오기<input type="file" accept="application/json" id="import" hidden></label>
      </div>
      <a class="link-btn" href="#today" style="align-self:center">오늘로 이동</a>`;
  }

  // ---------- 그리기 ----------
  // ---------- 날씨 (Open-Meteo, 키 없이 무료) ----------
  const WX_ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    part: '<path d="M8 3.5v1.5M3.5 8H5M4.8 4.8l1 1M11.2 4.8l-1 1"/><path d="M5.6 10.4A3 3 0 0 1 10.4 6.6"/><path d="M8 19h9a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8 12.5a3.3 3.3 0 0 0 0 6.5z"/>',
    cloud: '<path d="M7 18.5h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 11.5a3.5 3.5 0 0 0 1 7z"/>',
    rain: '<path d="M7 15.5h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 8.5a3.5 3.5 0 0 0 1 7z"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
    snow: '<path d="M7 15.5h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 8.5a3.5 3.5 0 0 0 1 7z"/><path d="M8.5 19.5h.01M12 21h.01M15.5 19.5h.01"/>',
    storm: '<path d="M7 15.5h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 8.5a3.5 3.5 0 0 0 1 7z"/><path d="M12.5 16.5l-2 3h3l-2 3"/>',
    fog: '<path d="M4 9h16M6 13h12M4 17h16"/>'
  };
  const wxKind = (c) => (c === 0 ? ['sun', '맑음'] : c <= 2 ? ['part', '구름 조금'] : c === 3 ? ['cloud', '흐림'] : c <= 48 ? ['fog', '안개'] : c <= 57 ? ['rain', '이슬비'] : c <= 67 ? ['rain', '비'] : c <= 77 ? ['snow', '눈'] : c <= 82 ? ['rain', '소나기'] : c <= 86 ? ['snow', '눈'] : ['storm', '뇌우']);
  const wxKey = () => prefs.wx.lat.toFixed(3) + ',' + prefs.wx.lon.toFixed(3);
  let wx = (() => { try { return JSON.parse(localStorage.getItem('lune:wx') || 'null'); } catch (e) { return null; } })();
  let wxFail = false, wxBusy = null;
  function wxLoad() {
    if (prefs.wxOff) return Promise.resolve(null);
    if (wx && wx.key === wxKey() && Date.now() - wx.at < 30 * 60000 && wx.d && wx.d.daily) return Promise.resolve(wx);
    if (wxBusy) return wxBusy;
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + prefs.wx.lat + '&longitude=' + prefs.wx.lon + '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&past_days=7&forecast_days=16';
    wxBusy = fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error('wx')))).then((d) => {
      wx = { key: wxKey(), at: Date.now(), d }; wxFail = false;
      try { localStorage.setItem('lune:wx', JSON.stringify(wx)); } catch (e) { /* 넘어가요 */ }
      return wx;
    }).catch(() => { wxFail = true; return null; }).finally(() => { wxBusy = null; });
    return wxBusy;
  }
  function wxHtml(date) {
    if (prefs.wxOff) return '';
    const ok = wx && wx.key === wxKey() && wx.d && wx.d.daily;
    if (!ok) return wxFail ? '<button class="wx wx-note" data-act="wx-retry">날씨 정보를 불러오지 못했습니다. 누르면 다시 시도합니다.</button>' : '<div class="wx wx-note" aria-hidden="true">날씨 불러오는 중…</div>';
    const dl = wx.d.daily; const i = dl.time.indexOf(date);
    if (i < 0) return '';
    const isT = date === today() && wx.d.current;
    const code = isT ? wx.d.current.weather_code : dl.weather_code[i];
    const [ico, txt] = wxKind(Number(code));
    const pop = dl.precipitation_probability_max ? dl.precipitation_probability_max[i] : null;
    const r = (v) => Math.round(v);
    return `<button class="wx" data-act="wx-set" aria-label="${esc(prefs.wx.name)} 날씨, ${txt}${isT ? ', 지금 ' + r(wx.d.current.temperature_2m) + '도' : ''}, 최저 ${r(dl.temperature_2m_min[i])}도, 최고 ${r(dl.temperature_2m_max[i])}도. 누르면 지역 변경">
      <svg class="wx-ico" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WX_ICONS[ico]}</svg>
      <span class="wx-main"><b>${isT ? r(wx.d.current.temperature_2m) + '° ' : ''}${txt}</b><span>최저 ${r(dl.temperature_2m_min[i])}° · 최고 ${r(dl.temperature_2m_max[i])}°${pop != null ? ' · 비 ' + pop + '%' : ''}</span></span>
      <span class="wx-place">${esc(prefs.wx.name)}</span></button>`;
  }
  function paintWx() {
    wxLoad().then(() => { const el = document.getElementById('wx-slot'); if (el) { el.innerHTML = wxHtml(ui.picked); liftPunct(el); } });
  }
  function wxSheet() {
    openSheet('날씨 지역', `
      <p class="muted" style="margin:0">지금 지역: ${esc(prefs.wx.name)}</p>
      <div class="wx-find"><input id="wx-q" placeholder="읍·면·동·리 (예: 조천읍, 역삼1동)" autocomplete="off" aria-label="동네 이름" enterkeyhint="search"><button type="button" class="btn ghost" data-act="wx-find">검색</button></div>
      <div id="wx-results" class="wx-results"></div>
      <button type="button" class="btn ghost" data-act="wx-here">현재 위치 사용</button>
      <label class="check-line"><input type="checkbox" name="wxoff" ${prefs.wxOff ? 'checked' : ''}><span>홈에서 날씨 숨기기</span></label>
      <p class="muted small-note">지역 찾기 © OpenStreetMap · 날씨 Open-Meteo</p>`,
      (f) => { prefs.wxOff = !!f.wxoff; savePrefs(); });
  }
  // 동네 찾기: OpenStreetMap(Nominatim)으로 읍·면·동·리까지 찾고, 안 되면 Open-Meteo로 한 번 더 찾아요. 누를 때만 찾아요(1초에 한 번).
  let wxLastFind = 0;
  const wxArea = (display) => String(display || '').split(',').map((v) => v.trim()).filter((v) => v && v !== '대한민국' && !/^\d[\d-]*$/.test(v)).slice(1).reverse().join(' ');
  function wxFind() {
    const q = ((document.getElementById('wx-q') || {}).value || '').trim(); const box = document.getElementById('wx-results'); if (!box || !q) return;
    if (Date.now() - wxLastFind < 1000) return; wxLastFind = Date.now();
    box.innerHTML = '<p class="muted" style="margin:0">찾는 중…</p>';
    const show = (list) => {
      if (!list.length) { box.innerHTML = '<p class="muted" style="margin:0">검색 결과가 없습니다. "조천읍", "성산리", "역삼1동"처럼 읍·면·동·리 또는 시·군·구 이름으로 입력하세요.</p>'; return; }
      box.innerHTML = list.slice(0, 8).map((x) => `<button type="button" class="wx-pick" data-act="wx-pick" data-lat="${Number(x.lat).toFixed(4)}" data-lon="${Number(x.lon).toFixed(4)}" data-name="${esc(x.name)}"><b>${esc(x.name)}</b><span>${esc(x.area)}</span></button>`).join('');
    };
    const osmQ = (text) => fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=kr&accept-language=ko&limit=10&q=' + encodeURIComponent(text))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('osm'))))
      .then((d) => (Array.isArray(d) ? d : []).filter((x) => x.lat && x.lon).map((x) => ({ name: x.name || String(x.display_name || '').split(',')[0], area: wxArea(x.display_name), full: String(x.display_name || ''), lat: x.lat, lon: x.lon })));
    // "용인시 차인구 모현읍"처럼 한 글자가 틀려도 찾게: 통째로 안 되면 낱말 하나씩(작은 지역부터) 찾고, 나머지 낱말과 비슷한 곳을 위로 올려요
    const stem = (w) => w.replace(/(특별자치도|특별자치시|특별시|광역시|도|시|군|구|읍|면|동|리|가)$/, '') || w;
    const near = (a, b) => { if (a === b) return true; if (a.length !== b.length) return a.includes(b) || b.includes(a); let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d <= 1; };
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const osm = async () => {
      let list = await osmQ(q);
      const words = q.split(/[\s,]+/).filter(Boolean);
      if (list.length || words.length < 2) return list;
      for (let i = words.length - 1; i >= 0 && !list.length; i--) {
        await wait(1100);
        const others = words.filter((_, j) => j !== i).map(stem);
        list = (await osmQ(words[i])).map((x) => {
          const parts = x.full.split(',').map((v) => stem(v.trim()));
          return Object.assign(x, { score: others.filter((o) => parts.some((pt) => near(pt, o))).length });
        }).sort((a, b) => b.score - a.score);
      }
      return list;
    };
    const om = () => fetch('https://geocoding-api.open-meteo.com/v1/search?count=8&language=ko&name=' + encodeURIComponent(q)).then((r) => r.json())
      .then((d) => (d.results || []).map((x) => ({ name: /[가-힣]/.test(x.name) ? x.name : q, area: [x.admin1, x.admin2].filter((v) => v && /[가-힣]/.test(v)).join(' ') || x.country || '', lat: x.latitude, lon: x.longitude })));
    osm().catch(() => []).then((list) => (list.length ? list : om().catch(() => null))).then((list) => {
      if (list === null) { box.innerHTML = '<p class="muted" style="margin:0">지금은 검색할 수 없습니다. 인터넷 연결을 확인하세요.</p>'; return; }
      show(list);
    });
  }
  // 지금 위치의 동네 이름 (모르면 "지금 있는 곳")
  function wxPlaceName(lat, lon) {
    return fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=ko&lat=' + lat + '&lon=' + lon).then((r) => r.json()).then((d) => {
      const a = (d && d.address) || {};
      return a.village || a.quarter || a.suburb || a.neighbourhood || a.town || a.city_district || a.borough || a.county || a.city || '지금 있는 곳';
    }).catch(() => '지금 있는 곳');
  }
  function setWx(name, lat, lon) { prefs.wx = { name, lat: Number(lat), lon: Number(lon) }; prefs.wxOff = false; savePrefs(); wx = null; wxFail = false; sheet.close(); render(); }

  // ---------- 알림 (lune이 열려 있을 때) ----------
  const canNotify = () => 'Notification' in window && 'serviceWorker' in navigator;
  function swReady() { return navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready); }
  function notify(title, body, tag) {
    const opt = { body, tag, icon: 'icon-192.png', badge: 'icon-192.png' };
    return swReady().then((reg) => reg.showNotification(title, opt)).catch(() => { try { new Notification(title, opt); } catch (e) { /* 못 보내요 */ } });
  }
  // 닫혀 있을 때 오는 알림 서버 (Firebase Functions, 하루결과 같은 프로젝트)
  const PUSH_API = 'https://asia-northeast3-harugyeol-e7866.cloudfunctions.net/lunePushApi';
  const TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul'; } catch (e) { return 'Asia/Seoul'; } })();
  let pushHealth = null; // null: 아직 모름, false: 서버 준비 안 됨, {publicKey}: 준비됨
  function checkPushServer() {
    return fetch(PUSH_API + '/health', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => { pushHealth = d && d.app === 'lune' && d.publicKey ? d : false; }).catch(() => { pushHealth = false; });
  }
  const b64key = (k) => { const s = (k + '='.repeat((4 - (k.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'); const raw = atob(s); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
  async function pushCall(path, body) {
    const token = await cloud().idToken();
    const r = await fetch(PUSH_API + path, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || '서버에 연결하지 못했습니다.');
    return j;
  }
  async function pushRegister() {
    const reg = await swReady();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64key(pushHealth.publicKey) });
    const ua = navigator.userAgent; const label = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : '이 기기';
    const j = await pushCall('/register', { subscription: sub.toJSON(), timezone: TZ, label });
    prefs.push = { id: j.id, expiresAt: j.expiresAt }; savePrefs();
  }
  const pushOn = () => !!(prefs.push && prefs.push.id && prefs.push.expiresAt > Date.now());
  function notifyCard() {
    let body;
    const perm = canNotify() ? Notification.permission : 'none';
    const signed = cloud().state === 'signedIn';
    const closedOk = signed && pushHealth && pushHealth.publicKey;
    const on = prefs.notify && perm === 'granted';
    if (perm === 'none') body = '<p class="muted" style="margin:0">아이폰은 Safari 공유 버튼에서 홈 화면에 추가한 뒤, 홈 화면의 lune으로 열어야 알림을 켤 수 있습니다.</p>';
    else if (perm === 'denied') body = '<p class="muted" style="margin:0">알림이 차단되어 있습니다. 아이폰 설정 → 알림 → lune에서 허용하세요.</p>';
    else if (on) body = `
        <p class="muted" style="margin:0">일정은 일정별로 설정한 시점에, 할 일은 설정한 알림 시간에 알립니다.</p>
        ${closedOk && !pushOn() ? '<button class="btn primary" data-act="push-on">백그라운드 알림</button>' : ''}
        <div class="field-row"><button class="btn ghost" data-act="notify-test">알림 확인</button><button class="btn ghost" data-act="notify-off">알림 끄기</button></div>`;
    else body = '<button class="btn primary" data-act="notify-on">알림 켜기</button>';
    const note = !on ? '' : pushOn() ? 'lune이 닫혀 있어도 이 기기로 알림을 받습니다.' : !signed ? '현재는 lune이 열려 있을 때만 알림을 받습니다. 로그인하면 백그라운드 알림을 사용할 수 있습니다.' : pushHealth === false ? '현재는 lune이 열려 있을 때만 알림을 받습니다. 백그라운드 알림은 서버를 설정하면 사용할 수 있습니다.' : 'lune이 열려 있을 때만 알림을 받습니다.';
    return `<div class="card settings">
        <div class="row"><h2>알림</h2><span class="muted">${on ? (pushOn() ? '켜짐 · 백그라운드' : '켜짐') : '꺼짐'}</span></div>
        ${body}
        ${note ? `<p class="muted small-note">${note}</p>` : ''}
      </div>`;
  }
  // 열려 있을 때 알림 (닫혀 있을 때 알림을 켠 기기는 서버가 보내니까 여기서는 안 보내요)
  const FIRED = 'lune:fired';
  function checkAlerts() {
    if (!prefs.notify || !canNotify() || Notification.permission !== 'granted' || pushOn() || !window.luneAlerts) return;
    const now = Date.now(); let fired = {};
    try { fired = JSON.parse(localStorage.getItem(FIRED) || '{}'); } catch (e) { fired = {}; }
    const from = Math.max(prefs.lastCheck || now - 60000, now - 10 * 60000);
    let changed = false;
    window.luneAlerts.due(db, from, now, TZ).forEach((m) => { if (!fired[m.tag]) { fired[m.tag] = now; changed = true; notify(m.title, m.body, m.tag); } });
    for (const [k, v] of Object.entries(fired)) if (now - v > 2 * 86400000) { delete fired[k]; changed = true; }
    if (changed) try { localStorage.setItem(FIRED, JSON.stringify(fired)); } catch (e) { /* 넘어가요 */ }
    prefs.lastCheck = now; savePrefs();
  }
  setInterval(checkAlerts, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkAlerts(); });
  if (prefs.notify && canNotify() && Notification.permission === 'granted') swReady().catch(() => {});
  checkPushServer().then(() => { if (tab() === 'settings') render(); });
  // 닫혀 있을 때 알림은 60일마다 다시 이어 둬요 (로그인한 채로 앱을 열면)
  let pushRenewed = false;
  window.addEventListener('lune-cloud', () => {
    if (pushRenewed || cloud().state !== 'signedIn' || !prefs.push || !prefs.notify) return;
    pushRenewed = true;
    if (prefs.push.expiresAt - Date.now() < 20 * 86400000) checkPushServer().then(() => { if (pushHealth) pushRegister().catch(() => {}); });
  });

  // ---------- 검색 ----------
  const SKINDS = ['전체', '일정', '할 일', '루틴', '일기'];
  const SEARCH_ICO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  function viewSearch() {
    const k = ui.sKind || '전체';
    return `
      <header class="head"><div><p>일정 · 할 일 · 루틴 · 일기</p><h1>검색</h1></div></header>
      <label class="search-box">${SEARCH_ICO}<input id="search-q" type="search" value="${esc(ui.q || '')}" placeholder="검색어 입력" autocomplete="off" enterkeyhint="search" aria-label="검색어"></label>
      <div class="pills">${SKINDS.map((n) => `<button class="pill" data-act="search-kind" data-kind="${n}" aria-pressed="${n === k}">${n}</button>`).join('')}</div>
      <div id="search-res" class="section">${searchResults()}</div>`;
  }
  function searchResults() {
    const q = (ui.q || '').trim().toLowerCase(); const k = ui.sKind || '전체';
    if (!q) return '<p class="empty">제목, 메모, 장소, 일기 내용을 검색합니다.</p>';
    const has = (...xs) => xs.some((v) => String(v || '').toLowerCase().includes(q));
    const re = new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const mark = (v) => esc(v).replace(re, (m) => '<mark>' + m + '</mark>');
    const snip = (v) => { const str = String(v || '').replace(/\s+/g, ' '); const i = str.toLowerCase().indexOf(q); if (i < 0) return ''; const a = Math.max(0, i - 16); return (a ? '…' : '') + str.slice(a, i + q.length + 30) + (i + q.length + 30 < str.length ? '…' : ''); };
    const t = today(); const near = (d) => (d ? Math.abs(diffDays(t, d)) : 99999);
    const groups = [];
    if (k === '전체' || k === '일정') groups.push(['일정', db.events.filter((e) => has(e.title, e.place, e.memo)).sort((a, b) => near(a.date) - near(b.date)).map((e) => ({
      act: `data-act="event-edit" data-id="${e.id}"`, title: e.title, dot: 'c-' + catKey(e.cat),
      meta: [isRep(e) ? repText(e) : isMulti(e) ? spanText(e) : label(e.date), e.place].filter(Boolean).join(' · '),
      extra: has(e.title) ? '' : snip(e.memo) || snip(e.place) }))]);
    if (k === '전체' || k === '할 일') groups.push(['할 일', db.todos.filter((x) => has(x.title, x.memo, ...subs(x).map((sb) => sb.title))).sort((a, b) => (a.done - b.done) || near(todoDay(a)) - near(todoDay(b))).map((x) => ({
      act: `data-act="todo-edit" data-id="${x.id}"`, title: x.title, dot: 'c-t' + Math.max(0, tcats().findIndex((c) => c.name === x.cat)), done: x.done,
      meta: [isPer(x) ? perText(x) : isRep(x) ? repText(x) : todoDay(x) ? label(todoDay(x)) : '날짜 없음', x.done ? '완료' : ''].filter(Boolean).join(' · '),
      extra: has(x.title) ? '' : snip(x.memo) || snip(subs(x).map((sb) => sb.title).join(', ')) }))]);
    if (k === '전체' || k === '루틴') groups.push(['루틴', db.routines.filter((r) => has(r.name, r.when)).map((r) => ({
      act: `data-act="routine-edit" data-id="${r.id}"`, title: r.name, dot: 'c-' + catKey(r.cat), meta: freqText(r) + (r.when ? ' · ' + r.when : ''), extra: '' }))]);
    if (k === '전체' || k === '일기') groups.push(['일기', Object.keys(db.diary).filter((d) => { const e = db.diary[d] || {}; return has(e.title, e.body); }).sort((a, b) => b.localeCompare(a)).map((d) => {
      const e = db.diary[d]; return { act: `data-act="search-diary" data-date="${d}"`, title: e.title || label(d), dot: '', meta: e.title ? label(d) : '', extra: snip(e.body) || '' }; })]);
    const total = groups.reduce((n, g) => n + g[1].length, 0);
    if (!total) return `<p class="empty">"${esc(ui.q.trim())}"${k === '전체' ? '' : ' (' + k + ')'}에 대한 검색 결과가 없습니다.</p>`;
    return groups.filter((g) => g[1].length).map(([name, list]) => `
      <div class="row s-head"><h2>${name}</h2><span class="muted">${list.length}개</span></div>
      ${list.slice(0, 30).map((r) => `<button class="s-row ${r.done ? 'done' : ''}" ${r.act}>${r.dot ? `<span class="dot ${r.dot}"></span>` : '<span class="dot s-diary"></span>'}<span class="s-main"><span class="s-title">${mark(r.title)}</span>${r.meta ? `<span class="s-meta">${esc(r.meta)}</span>` : ''}${r.extra ? `<span class="s-extra">${mark(r.extra)}</span>` : ''}</span></button>`).join('')}
      ${list.length > 30 ? `<p class="muted" style="margin:0">${list.length - 30}개 더 있습니다. 검색어를 더 구체적으로 입력하세요.</p>` : ''}`).join('');
  }
  document.addEventListener('input', (ev) => {
    if (ev.target.id !== 'search-q') return;
    ui.q = ev.target.value;
    const box = document.getElementById('search-res'); if (box) { box.innerHTML = searchResults(); liftPunct(box); }
  });
  const VIEWS = { search: viewSearch, today: viewToday, calendar: viewCalendar, todo: viewTodo, routine: viewRoutine, diary: viewDiary, settings: viewSettings, login: viewLogin };
  // 느좋체는 : · – ~ / 가 숫자보다 낮게 앉아서, 느좋체로 쓴 곳에서만 글자 높이 가운데로 살짝 올려요 (페이퍼로지는 원래 가운데예요)
  const PUNCT = { ':': '-0.1em', '·': '-0.045em', '–': '-0.05em', '-': '-0.05em', '~': '-0.07em', '/': '-0.035em' };
  function liftPunct(root) {
    if (!root || !document.createTreeWalker) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (/[:·–~\/-]/.test(n.nodeValue) && n.parentElement && !n.parentElement.closest('input, textarea, select, option, script, style, svg, .pc') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    for (const n of list) {
      const frag = document.createElement('span'); frag.className = 'pcw';
      n.nodeValue.split(/([:·–~\/-])/).forEach((part) => {
        if (!part) return;
        if (PUNCT[part]) { const sp = document.createElement('span'); sp.className = 'pc'; sp.style.setProperty('--lift', PUNCT[part]); sp.textContent = part; frag.appendChild(sp); } else frag.appendChild(document.createTextNode(part));
      });
      n.replaceWith(frag);
    }
  }
  let holdLock = false; let holdPending = false;
  function render() {
    if (holdLock) { holdPending = true; return; }
    let t = VIEWS[tab()] ? tab() : 'today';
    if ((cloud().state === 'signedOut' || cloud().state === 'verify') && !localStorage.getItem('lune:local') && t !== 'login') t = 'login';
    if (t === 'login' && cloud().state === 'signedIn') t = 'today';
    paintCats();
    const tlBox = document.getElementById('tl-scroll'); const tlTop = tlBox ? tlBox.scrollTop : null;
    app.dataset.view = t; app.innerHTML = VIEWS[t]();
    if (t === 'routine') { const box = document.getElementById('tl-scroll'); if (box) { if (tlJump || tlTop === null) tlScroll(); else box.scrollTop = tlTop; } tlJump = false; } else tlJump = true;
    document.querySelectorAll('.tabbar a').forEach((a) => { if (a.dataset.tab === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    fab.hidden = !['today', 'calendar', 'todo', 'routine'].includes(t);
    fab.setAttribute('aria-label', { today: '일정 추가', calendar: '일정 추가', todo: '할 일 추가', routine: '루틴 추가' }[t] || '추가하기');
    document.querySelector('.tabbar').hidden = t === 'login';
    if (t === 'today') paintWx();
    if (t === 'search') { const q = document.getElementById('search-q'); if (q && !ui.q) setTimeout(() => q.focus(), 60); }
    if (t === 'diary') { paintPhotos(); growDiary(app.querySelector('#diary-form textarea')); }
    liftPunct(app);
    fitMemos(app);
    document.title = 'lune';
  }
  window.addEventListener('hashchange', () => { saveDiary(); render(); window.scrollTo(0, 0); });

  // ---------- 입력 시트 ----------
  const sheet = document.getElementById('sheet');
  const sheetForm = document.getElementById('sheet-form');
  const sheetBody = document.getElementById('sheet-body');
  const sheetDel = document.getElementById('sheet-delete');
  let onSave = null, onDelete = null, delMsg = '삭제하시겠습니까?', sheetCtx = null;
  const catOptions = (sel, kind = 'k') => `<div class="opt-grid" role="radiogroup" aria-label="카테고리">${catList(kind).map((c, i) => `<label class="c-${kind}${i}"><input type="radio" name="cat" value="${c.name}" ${c.name === sel ? 'checked' : ''}><span><span class="dot"></span>${esc(cn(c.name))}</span></label>`).join('')}</div>`;
  function openSheet(title, html, save, del, msg) {
    delMsg = msg || '삭제하시겠습니까?';
    document.getElementById('sheet-title').textContent = title;
    sheetBody.innerHTML = html;
    liftPunct(sheetBody);
    onSave = save; onDelete = del || null;
    sheetDel.hidden = !del;
    sheet.showModal(); sheet.querySelectorAll('textarea[name="memo"]').forEach((t) => growMemo(t));
    const first = sheetBody.querySelector('input[type=text], input:not([type])');
    if (first && !sheetBody.querySelector('#bag-edit')) setTimeout(() => first.focus(), 50);
  }
  sheetForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(sheetForm));
    if (onSave && onSave(f) !== false) { save(); sheet.close(); render(); }
  });
  sheet.addEventListener('click', (ev) => { if (ev.target === sheet || ev.target.closest('[data-close]')) sheet.close(); });
  sheetDel.addEventListener('click', () => { if (onDelete && confirm(delMsg)) { onDelete(); save(); sheet.close(); render(); } });

  // 일정 알림: 언제 올지 일정마다 골라요
  const ALERTS = [['', '없음'], ['0', '시작 시각'], ['10', '10분 전'], ['30', '30분 전'], ['60', '1시간 전'], ['1440', '하루 전'], ['at', '시간 정하기']];
  function alertField(e) {
    const a = String(e.alert || ''); const isAt = a.startsWith('at:');
    return `<div class="field"><span>알림</span><div class="opt-grid">${ALERTS.map(([v, l]) => `<label><input type="radio" name="alert" value="${v}" ${(isAt ? v === 'at' : v === a) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div><span class="muted small-note" id="alert-note"></span></div>
      <label class="field" data-alert="at"><span>알림 시간 (일정 당일)</span><input type="time" name="alertAt" value="${isAt ? esc(a.slice(3, 8)) : '09:00'}"></label>`;
  }
  function alertSync() {
    const sync = () => {
      const v = (sheetForm.querySelector('input[name=alert]:checked') || {}).value || '';
      sheetForm.querySelectorAll('[data-alert]').forEach((el) => { el.hidden = el.dataset.alert !== v; });
      const note = document.getElementById('alert-note'); const st = sheetForm.querySelector('input[name=start]');
      if (note) note.textContent = !v ? '' : !prefs.notify ? '설정에서 알림을 켜야 받을 수 있습니다.' : ['0', '10', '30', '60', '1440'].includes(v) && st && !st.value ? '시작 시간이 없으면 오전 9시를 기준으로 합니다.' : '';
    };
    sheetForm.querySelectorAll('input[name=alert], input[name=start]').forEach((el) => el.addEventListener('change', sync));
    sync();
  }
  function repField(o) {
    const r = o.repeat || {}; const t = r.type || '';
    const wd = r.days && r.days.length ? r.days : [parse(o.date || today()).getDay()];
    return `<div class="field"><span>반복</span><div class="opt-grid">${REP.map(([v, l]) => `<label><input type="radio" name="rtype" value="${v}" ${t === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
      <div class="field" data-rep="weekly"><span>요일</span><div class="opt-grid">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" name="rday" value="${d}" ${wd.includes(d) ? 'checked' : ''}><span>${WD[d]}</span></label>`).join('')}</div></div>
      <label class="field" data-rep="daily weekly monthly yearly"><span>반복 종료일 (비워 두면 계속 반복)</span><input type="date" name="runtil" value="${esc(r.until || '')}"></label>`;
  }
  function repSync() {
    const sync = () => { const t = (sheetForm.querySelector('input[name=rtype]:checked') || {}).value || ''; sheetForm.querySelectorAll('[data-rep]').forEach((el) => { el.hidden = !el.dataset.rep.split(' ').includes(t); }); };
    sheetForm.querySelectorAll('input[name=rtype]').forEach((el) => el.addEventListener('change', sync));
    sync();
  }
  function readRep(f, start) {
    const type = f.rtype || ''; if (!type) return null;
    let days = [...sheetForm.querySelectorAll('input[name=rday]:checked')].map((x) => Number(x.value));
    if (type === 'weekly' && !days.length) days = [parse(start).getDay()];
    return { type, days: type === 'weekly' ? days : [], until: f.runtil && f.runtil >= start ? f.runtil : '' };
  }
  const skipBtn = (o, occ, what) => (isRep(o) && occ ? `<button type="button" class="btn ghost occ-skip" data-act="occ-skip">${esc(label(occ))} ${what}만 빼기</button>` : '');
  function eventSheet(e, date, occ) {
    const isNew = !e; e = e || { date: date || today(), start: '', end: '', title: '', cat: '기본', place: '' };
    openSheet(isNew ? '일정 추가' : '일정 편집', `
      <label class="field"><span>제목</span><input name="title" value="${esc(e.title)}" required autocomplete="off"></label>
      <div class="field-row"><label class="field"><span>시작 날짜</span><input type="date" name="date" value="${e.date}" required></label><label class="field"><span>끝 날짜</span><input type="date" name="endDate" value="${esc(isMulti(e) ? e.endDate : '')}"></label></div>
      <div class="field-row"><label class="field"><span>시작 시간</span><input type="time" name="start" value="${esc(e.start)}"></label><label class="field"><span>끝 시간</span><input type="time" name="end" value="${esc(e.end)}"></label></div>
      <label class="field"><span>장소</span><input name="place" value="${esc(e.place)}" autocomplete="off"></label>
      <label class="field"><span>메모</span><textarea name="memo" rows="2" placeholder="메모 입력">${esc(e.memo || '')}</textarea></label>
      ${alertField(e)}
      ${repField(e)}
      <div class="field"><span>카테고리</span>${catOptions(e.cat)}</div>
      ${skipBtn(e, occ, '일정')}`,
      (f) => {
        if (!f.title.trim()) return false;
        const v = { title: f.title.trim(), date: f.date, endDate: f.endDate && f.endDate > f.date ? f.endDate : '', start: f.start, end: f.end, place: f.place.trim(), memo: (f.memo || '').trim(), cat: f.cat || '기본', repeat: readRep(f, f.date), alert: f.alert === 'at' ? 'at:' + (f.alertAt || '09:00') : f.alert || '' };
        if (f.endDate && f.endDate < f.date) { alert('종료일이 시작일보다 빠릅니다.'); return false; }
        if (isNew) db.events.push(Object.assign({ id: uid() }, v)); else Object.assign(e, v);
        if (!isRep(e) || !occ) { ui.picked = v.date; ui.calDay = v.date; ui.calMonth = v.date.slice(0, 7); }
      },
      isNew ? null : () => { tomb(e.id); db.events = db.events.filter((x) => x.id !== e.id); }, isRep(e) ? '반복 일정 전체를 삭제하시겠습니까?' : '');
    sheetCtx = { item: e, occ }; repSync(); alertSync();
  }
  const subLine = (sb) => `<div class="sub-line" data-sid="${sb.id}"><input value="${esc(sb.title)}" placeholder="하위 할 일" autocomplete="off" aria-label="하위 할 일"><button type="button" class="icon-btn sub-x" data-act="sub-x" aria-label="하위 할 일 삭제"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  function addSubLine(after) {
    const box = document.getElementById('subs-edit'); if (!box) return;
    const t = document.createElement('div'); t.innerHTML = subLine({ id: uid(), title: '' }); const line = t.firstChild;
    if (after && after.nextSibling) box.insertBefore(line, after.nextSibling); else box.appendChild(line);
    line.querySelector('input').focus();
  }
  sheetForm.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing && ev.target.id === 'wx-q') { ev.preventDefault(); wxFind(); } });
  sheetForm.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing && ev.target.closest('.sub-line')) { ev.preventDefault(); if (ev.target.closest('#bag-edit')) addBagLine(ev.target.closest('.sub-line')); else addSubLine(ev.target.closest('.sub-line')); } });
  // 할 일 날짜 옮기기 · 다시 하기 (반복 할 일은 해당 날짜만 이동)
  function moveField(x, occ) {
    const from = occ || x.date || today(); const tmr = addDays(today(), 1);
    return `<div class="field"><span>${isRep(x) ? esc(label(from)) + ' 할 일 이동' : '날짜 이동'}</span><div class="move-row">
      ${from !== tmr ? '<button type="button" class="bag-item" data-act="todo-move" data-to="' + tmr + '">내일로 이동</button>' : ''}
      <label class="bag-item move-pick">날짜 변경<input type="date" data-move="move" value="${from}" aria-label="옮길 날짜 고르기"></label>
      <label class="bag-item move-pick">다시 하기<input type="date" data-move="copy" value="${addDays(from, 1)}" aria-label="또 할 날짜 고르기"></label>
    </div></div>`;
  }
  function moveTodo(mode, to) {
    const x = sheetCtx && sheetCtx.item; if (!x || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return;
    const occ = sheetCtx.occ;
    const copy = { id: uid(), done: false, title: x.title, memo: x.memo || '', cat: x.cat, quad: x.quad || 0, slot: x.slot, date: to, due: '', subs: subs(x).map((sb) => ({ id: uid(), title: sb.title, done: false })) };
    if (mode === 'copy') db.todos.push(copy);
    else if (isRep(x)) { const o = occ || x.date; x.skip = (x.skip || []).filter((d) => d !== o).concat(o); if (x.doneOn) delete x.doneOn[o]; db.todos.push(copy); }
    else { x.date = to; if (x.due && x.due < to) x.due = ''; }
    save(); sheet.close(); render();
    toast(esc(label(to)) + (mode === 'copy' ? '에 다시 추가했습니다' : '로 이동했습니다'));
  }
  function toast(html) {
    let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function todoSheet(x, per, occ) {
    const isNew = !x; x = x || (per ? { title: '', cat: tcats()[0].name, period: per.period, pk: per.pk, date: '', due: '' } : { title: '', cat: tcats()[0].name, date: ui.todoDay, due: '' });
    const pp = isPer(x);
    const canKind = !isRep(x);
    const wk0 = x.period === 'week' ? x.pk : x.period === 'month' ? (x.pk === today().slice(0, 7) ? weekStart(today()) : weekStart(x.pk + '-01')) : weekStart(x.date || x.due || today());
    const mo0 = x.period === 'month' ? x.pk : x.period === 'week' ? x.pk.slice(0, 7) : (x.date || x.due || today()).slice(0, 7);
    const kind0 = pp ? x.period : 'date';
    const stepper = (k, txt) => `<div class="pk-step"><button type="button" class="icon-btn" data-act="pk-step" data-k="${k}" data-d="-1" aria-label="${k === 'week' ? '이전 주' : '이전 달'}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span class="pk-text" id="pk-${k}-text">${esc(txt)}</span><button type="button" class="icon-btn" data-act="pk-step" data-k="${k}" data-d="1" aria-label="${k === 'week' ? '다음 주' : '다음 달'}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>`;
    openSheet(isNew ? (pp ? (x.period === 'week' ? '주간 할 일 추가' : '월간 할 일 추가') : '할 일 추가') : '할 일 편집', `
      <label class="field"><span>할 일</span><input name="title" value="${esc(x.title)}" required autocomplete="off"></label>
      ${canKind ? `<div class="field"><span>구분</span><div class="seg pk-kind">${[['date', '날짜'], ['week', '주간'], ['month', '월간']].map(([k, l]) => `<button type="button" data-act="pk-kind" data-k="${k}" aria-pressed="${k === kind0}">${l}</button>`).join('')}</div><input type="hidden" name="pkind" value="${kind0}"><input type="hidden" name="pkw" value="${wk0}"><input type="hidden" name="pkm" value="${mo0}"></div>
      <div class="field" data-kind="week"><span>기간</span>${stepper('week', weekLabel(wk0))}</div>
      <div class="field" data-kind="month"><span>기간</span>${stepper('month', monthLabel(mo0))}</div>` : ''}
      <div data-kind="date" class="kind-date"><div class="field-row"><label class="field"><span>예정일</span><input type="date" name="date" value="${esc(x.date || '')}"></label><label class="field"><span>마감일</span><input type="date" name="due" value="${esc(x.due || '')}"></label></div>
      <button type="button" class="link-btn date-clear" data-act="date-clear">마감일만 설정</button>
      <label class="field"><span>알림 시간</span><input type="time" name="time" value="${esc(x.time || '')}"></label></div>
      <div class="field"><span>하위 할 일</span><div class="subs-edit" id="subs-edit">${subs(x).map(subLine).join('')}</div><button type="button" class="bag-item bag-add sub-add" data-act="sub-add">+ 추가</button></div>
      <label class="field"><span>메모</span><textarea name="memo" rows="2" placeholder="메모 입력">${esc(x.memo || '')}</textarea></label>
      <div data-kind="date">${repField(Object.assign({}, x, { date: x.date || ui.todoDay }))}</div>
      <div class="field"><span>카테고리</span>${catOptions(x.cat, 't')}</div>
      ${isNew || pp ? '' : `<div data-kind="date">${moveField(x, occ)}</div>`}
      ${pp ? '' : skipBtn(x, occ, '할 일')}`,
      (f) => {
        if (!f.title.trim()) return false;
        const kind = canKind ? (f.pkind || kind0) : kind0; const per = kind !== 'date';
        const rep = per ? null : readRep(f, f.date || ui.todoDay);
        const old = new Map(subs(x).map((sb) => [sb.id, sb]));
        const ss = [...sheetForm.querySelectorAll('.sub-line')].map((el) => ({ id: el.dataset.sid, title: el.querySelector('input').value.trim() })).filter((sb) => sb.title).map((sb) => ({ id: sb.id, title: sb.title, done: !!(old.get(sb.id) || {}).done }));
        const v = per ? { title: f.title.trim(), date: '', due: '', cat: f.cat || tcats()[0].name, repeat: null, memo: (f.memo || '').trim(), subs: ss, time: '', period: kind, pk: kind === 'week' ? (f.pkw || wk0) : (f.pkm || mo0) }
          : { title: f.title.trim(), date: f.date || (rep ? ui.todoDay : ''), due: rep ? '' : f.due || '', cat: f.cat || tcats()[0].name, repeat: rep, memo: (f.memo || '').trim(), subs: ss, time: f.time || '' };
        if (per && !isNew && (x.period !== v.period || x.pk !== v.pk)) delete x.ord;
        if (isNew) db.todos.push(Object.assign({ id: uid(), done: false }, v)); else { Object.assign(x, v); if (!per) { delete x.period; delete x.pk; } }
        if (per) { if (kind === 'week') ui.todoWeek = v.pk; else ui.todoMonth = v.pk; }
        if (v.date && !(rep && occ)) ui.todoDay = v.date;
      },
      isNew ? null : () => { tomb(x.id); db.todos = db.todos.filter((t) => t.id !== x.id); }, isRep(x) ? '반복 할 일 전체를 삭제하시겠습니까?' : '');
    sheetCtx = { item: x, occ }; repSync(); kindSync();
  }
  const weekLabel = (ws) => weekText(ws) + (ws === weekStart(today()) ? ' · 이번 주' : '');
  const monthLabel = (m) => monthText(m) + (m === today().slice(0, 7) ? ' · 이번 달' : '');
  function kindSync() {
    const k = (sheetForm.querySelector('input[name=pkind]') || {}).value || 'date';
    sheetForm.querySelectorAll('[data-kind]').forEach((el) => { el.hidden = el.dataset.kind !== k; });
    sheetForm.querySelectorAll('[data-act=pk-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
  }
  function routineSheet(r) {
    const isNew = !r; r = r || { name: '', when: '', cat: '기본', start: today() };
    const f = freqOf(r);
    const types = [['daily', '매일'], ['days', '요일 고르기'], ['interval', '며칠마다'], ['week', '일주일에 몇 번'], ['month', '한 달에 몇 번']];
    openSheet(isNew ? '루틴 추가' : '루틴 편집', `
      <label class="field"><span>이름</span><input name="name" value="${esc(r.name)}" required autocomplete="off"></label>
      <div class="field"><span>반복 주기</span><div class="opt-grid" id="freq-types">${types.map(([v, l]) => `<label><input type="radio" name="ftype" value="${v}" ${f.type === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
      <div class="field" data-freq="days"><span>요일</span><div class="opt-grid">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" name="fday" value="${d}" ${f.days.includes(d) ? 'checked' : ''}><span>${WD[d]}</span></label>`).join('')}</div></div>
      <label class="field" data-freq="interval week month"><span id="fn-label">횟수</span><input type="number" name="fn" min="1" max="31" value="${f.n}" inputmode="numeric"></label>
      <div class="field-row"><label class="field"><span>시작 시간</span><input type="time" name="tStart" value="${esc(r.tStart || '')}"></label><label class="field"><span>끝 시간</span><input type="time" name="tEnd" value="${esc(r.tEnd || '')}"></label></div>
      <label class="field"><span>시작 날짜</span><input type="date" name="start" value="${esc(r.start || today())}"></label>
      <label class="field"><span>메모 (예: 아침, 자기 전)</span><input name="when" value="${esc(r.when)}" autocomplete="off"></label>
      <div class="field"><span>카테고리</span>${catOptions(r.cat)}</div>`,
      (form) => {
        if (!form.name.trim()) return false;
        const days = [...sheetForm.querySelectorAll('input[name=fday]:checked')].map((x) => Number(x.value));
        const type = form.ftype || 'daily';
        if (type === 'days' && !days.length) { alert('요일을 하나 이상 선택하세요.'); return false; }
        if (form.tStart && form.tEnd && form.tEnd <= form.tStart) { alert('끝 시간은 시작 시간보다 늦어야 합니다.'); return false; }
        const v = { name: form.name.trim(), when: form.when.trim(), cat: form.cat || '기본', start: form.start || today(), tStart: form.tStart || '', tEnd: form.tStart ? form.tEnd || '' : '', freq: { type, days, n: Math.max(1, Math.min(31, Number(form.fn) || 1)) } };
        if (isNew) db.routines.push(Object.assign({ id: uid() }, v)); else Object.assign(r, v);
      },
      isNew ? null : () => { tomb(r.id); db.routines = db.routines.filter((x) => x.id !== r.id); });
    const sync = () => {
      const type = (sheetForm.querySelector('input[name=ftype]:checked') || {}).value || 'daily';
      sheetForm.querySelectorAll('[data-freq]').forEach((el) => { el.hidden = !el.dataset.freq.split(' ').includes(type); });
      const lab = document.getElementById('fn-label');
      if (lab) lab.textContent = { interval: '반복 간격(일)', week: '일주일에 몇 번?', month: '한 달에 몇 번?' }[type] || '횟수';
    };
    sheetForm.querySelectorAll('input[name=ftype]').forEach((el) => el.addEventListener('change', sync));
    sync();
  }
  function bagSheet(b) {
    const isNew = !b; b = b || { name: '' };
    openSheet(isNew ? '준비물 추가' : '준비물 편집', `
      <label class="field"><span>이름</span><input name="name" value="${esc(b.name)}" required autocomplete="off"></label>`,
      (f) => {
        if (!f.name.trim()) return false;
        const v = { name: f.name.trim() };
        const d = ui.picked;
        if (isNew) db.bagDays[d] = dayBag(d).concat(Object.assign({ id: uid() }, v)); else Object.assign(b, v);
      },
      isNew ? null : () => { tomb(b.id); const d = ui.picked; db.bagDays[d] = dayBag(d).filter((x) => x.id !== b.id); if (!db.bagDays[d].length) delete db.bagDays[d]; });
  }
  function catSheet(i, kind = 'k') {
    const isT = kind === 't';
    const field = isT ? 'todoCats' : 'categories';
    const arrs = () => (isT ? [db.todos] : [db.events, db.routines]);
    const isNew = i == null; const c = isNew ? { name: '', color: '#6576B8' } : catList(kind)[i];
    openSheet(isNew ? (isT ? '할 일 카테고리 추가' : '일정 카테고리 추가') : '카테고리 편집', `
      <label class="field"><span>이름</span><input name="name" value="${esc(c.name)}" required autocomplete="off"></label>
      <label class="field"><span>색</span><input type="color" name="color" value="${okColor(c.color)}" style="padding:4px;height:46px"></label>
`,
      (f) => {
        const name = f.name.trim(); if (!name) return false;
        if (!db[field] || !db[field].length) db[field] = (isT ? DEFAULT_TCATS : DEFAULT_CATS).map((x) => Object.assign({}, x));
        const list = db[field];
        if (list.some((x, j) => x.name === name && j !== i)) { alert('같은 이름의 카테고리가 이미 있습니다.'); return false; }
        db.catRev = Date.now();
        if (isNew) { list.push({ name, color: okColor(f.color) }); return; }
        const old = list[i].name;
        list[i] = { name, color: okColor(f.color) };
        if (old !== name) for (const arr of arrs()) arr.forEach((x) => { if (x.cat === old) x.cat = name; });
        const to = Math.max(0, Math.min(list.length - 1, Number(f.pos)));
        if (Number.isFinite(to) && to !== i) { const [m] = list.splice(i, 1); list.splice(to, 0, m); }
      },
      isNew || catList(kind).length <= 1 ? null : () => {
        db.catRev = Date.now();
        const list = db[field]; const old = list[i].name; list.splice(i, 1);
        const to = list[0].name;
        for (const arr of arrs()) arr.forEach((x) => { if (x.cat === old) x.cat = to; });
      });
  }
  // 준비물 목록: 지우기는 바로, 이름 고치기·새로 넣기는 창을 닫을 때 한 번에 저장해요 (창은 계속 열려 있어요)
  const X_ICO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const bagLine = (b) => `<div class="sub-line" data-bid="${b ? b.id : ''}"><input value="${b ? esc(b.name) : ''}" placeholder="준비물" autocomplete="off" aria-label="준비물"><button type="button" class="icon-btn sub-x" data-act="bag-del" aria-label="${b ? esc(b.name) + ' ' : ''}삭제">${X_ICO}</button></div>`;
  function addBagLine(after) {
    const box = document.getElementById('bag-edit'); if (!box) return;
    const t = document.createElement('div'); t.innerHTML = bagLine(null); const line = t.firstChild;
    if (after && after.nextSibling) box.insertBefore(line, after.nextSibling); else box.appendChild(line);
    line.querySelector('input').focus();
  }
  function bagManage() {
    const d = ui.picked;
    openSheet('준비물 목록', `<p class="muted" style="margin:0">${esc(label(d))}의 준비물입니다. ×를 누르면 바로 삭제됩니다.</p>
      <div class="subs-edit" id="bag-edit" data-date="${d}">${dayBag(d).map(bagLine).join('')}</div>
      <button type="button" class="bag-item bag-add sub-add" data-act="bag-line">+ 추가</button>`, () => {});
    sheetCtx = { bag: d };
  }
  function applyBagEdits(d) {
    const box = document.getElementById('bag-edit'); if (!box) return;
    let list = dayBag(d).slice(); let changed = false;
    box.querySelectorAll('.sub-line').forEach((el) => {
      const name = el.querySelector('input').value.trim(); const id = el.dataset.bid;
      if (id) { const b = list.find((x) => x.id === id); if (b && name && b.name !== name) { b.name = name; changed = true; } }
      else if (name) { list.push({ id: uid(), name }); changed = true; }
    });
    if (changed) { db.bagDays[d] = list; save(); }
  }
  sheet.addEventListener('close', () => { if (sheetCtx && sheetCtx.bag) { const d = sheetCtx.bag; applyBagEdits(d); sheetCtx = null; render(); } });

  // ---------- 누르기 ----------
  // 끌어서 순서 바꾸기: 설정의 카테고리, 투두의 할 일 (길게 누른 뒤 끌기, 짧게 누르면 원래 동작)
  const DRAG_SEL = '#app [data-act="cat-edit"], #app .todo-row[data-tid]';
  const drag = { el: null, timer: 0, x: 0, y: 0, on: false, eat: false };
  const dragItems = (el) => [...el.parentElement.children].filter((c) => c.matches(el.dataset.tid ? '.todo-row[data-tid]' : '[data-act="cat-edit"]'));
  const dragEnd = (ok) => {
    clearTimeout(drag.timer);
    const el = drag.el; drag.el = null;
    if (!drag.on || !el) { drag.on = false; return; }
    drag.on = false; holdLock = false; holdPending = false; drag.eat = true; setTimeout(() => { drag.eat = false; }, 400);
    el.classList.remove('dragging'); document.body.classList.remove('is-dragging');
    if (!ok) { render(); return; }
    if (el.dataset.tid) {
      const ids = dragItems(el).map((r) => r.dataset.tid);
      ids.forEach((id, i) => { const t = db.todos.find((x) => x.id === id); if (t) t.ord = i; });
      save(); render(); return;
    }
    const kind = el.dataset.kind; const isT = kind === 't'; const field = isT ? 'todoCats' : 'categories';
    const order = dragItems(el).map((b) => Number(b.dataset.i));
    if (order.every((v, i) => v === i)) { render(); return; }
    if (!db[field] || !db[field].length) db[field] = (isT ? DEFAULT_TCATS : DEFAULT_CATS).map((x) => Object.assign({}, x));
    const list = catList(kind);
    db[field] = order.map((i) => Object.assign({}, list[i]));
    db.catRev = Date.now(); save(); render();
  };
  document.addEventListener('pointerdown', (ev) => {
    const el = ev.target.closest && ev.target.closest(DRAG_SEL);
    if (!el || ev.button > 0 || (ev.target.closest('.sub') && el.dataset.tid)) return;
    drag.el = el; drag.x = ev.clientX; drag.y = ev.clientY; drag.on = false;
    clearTimeout(drag.timer);
    drag.timer = setTimeout(() => {
      if (drag.el !== el || !el.isConnected || dragItems(el).length < 2) { if (drag.el === el) drag.el = null; return; }
      drag.on = true; holdLock = true; el.classList.add('dragging'); document.body.classList.add('is-dragging');
      if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) { /* 진동 없음 */ }
    }, 380);
  });
  document.addEventListener('pointermove', (ev) => {
    if (!drag.el) return;
    if (!drag.on) { if (Math.abs(ev.clientX - drag.x) > 8 || Math.abs(ev.clientY - drag.y) > 8) { clearTimeout(drag.timer); drag.el = null; } return; }
    ev.preventDefault();
    const el = drag.el; const box = el.parentElement;
    const over = document.elementFromPoint(ev.clientX, ev.clientY);
    const tgt = over && over.closest && over.closest(DRAG_SEL);
    if (!tgt || tgt === el || tgt.parentElement !== box || !!tgt.dataset.tid !== !!el.dataset.tid) return;
    const r = tgt.getBoundingClientRect();
    const after = el.dataset.tid ? ev.clientY > r.top + r.height / 2 : (ev.clientY > r.bottom ? true : ev.clientY < r.top ? false : ev.clientX > r.left + r.width / 2);
    box.insertBefore(el, after ? tgt.nextSibling : tgt);
  }, { passive: false });
  document.addEventListener('touchmove', (ev) => { if (drag.on) ev.preventDefault(); }, { passive: false });
  document.addEventListener('pointerup', () => dragEnd(true));
  document.addEventListener('pointercancel', () => dragEnd(drag.on));
  document.addEventListener('contextmenu', (ev) => { if (ev.target.closest && ev.target.closest(DRAG_SEL)) ev.preventDefault(); });
  document.addEventListener('click', (ev) => { if (drag.eat) { ev.stopPropagation(); ev.preventDefault(); drag.eat = false; } }, true);

  let fitT = 0; window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => fitMemos(app), 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitMemos(app));
  document.addEventListener('keydown', (ev) => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('div[role="button"][data-act]')) { ev.preventDefault(); ev.target.click(); }
  });
  const growMemo = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  document.addEventListener('input', (ev) => { if (ev.target.matches && ev.target.matches('textarea[name="memo"]')) growMemo(ev.target); });
  document.addEventListener('click', (ev) => {
    const jump = ev.target.closest('input[data-jump], input[data-move]');
    if (jump) { try { if (jump.showPicker) jump.showPicker(); } catch (e) { /* 휴대폰은 바로 열려요 */ } return; }
    if (ev.target.closest('a.memo-link')) return;
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act, id = el.dataset.id;
    if (a === 'memo-toggle') {
      const box = el.closest('.memo-line'), key = box && box.dataset.mkey; if (!key) return;
      const open = !memoOpen.has(key); if (open) memoOpen.add(key); else memoOpen.delete(key);
      document.querySelectorAll('.memo-line[data-mkey]').forEach((b) => { if (b.dataset.mkey !== key) return; b.classList.toggle('open', open); const bt = b.querySelector('.memo-more'); if (bt) { bt.textContent = open ? '접기' : '펼치기'; bt.setAttribute('aria-expanded', String(open)); } });
      return;
    }
    const find = (arr) => arr.find((x) => x.id === id);
    switch (a) {
      case 'pick': ui.picked = el.dataset.date; if (el.classList.contains('back-today')) ui.weekOf = ui.picked; break;
      case 'week': ui.weekOf = addDays(weekStart(ui.weekOf || ui.picked), 7 * Number(el.dataset.step)); break;
      case 'bag': { const m = db.bagDone[ui.picked] = db.bagDone[ui.picked] || {}; m[id] = !m[id]; save(); break; }
      case 'bag-new': bagSheet(); return;
      case 'bag-manage': bagManage(); return;
      case 'bag-line': addBagLine(); return;
      case 'bag-del': {
        const line = el.closest('.sub-line'); const bid = line && line.dataset.bid; const d = sheetCtx && sheetCtx.bag;
        if (bid && d) { tomb(bid); db.bagDays[d] = dayBag(d).filter((x) => x.id !== bid); if (!db.bagDays[d].length) delete db.bagDays[d]; if (db.bagDone[d]) delete db.bagDone[d][bid]; save(); }
        if (line) line.remove();
        render(); return;
      }
      case 'bag-edit': sheet.close(); bagSheet(find(dayBag(ui.picked))); return;
      case 'event-edit': eventSheet(find(db.events), null, el.dataset.occ); return;
      case 'month': { const [y, m] = ui.calMonth.split('-').map(Number); const d = new Date(y, m - 1 + Number(el.dataset.step), 1); ui.calMonth = d.getFullYear() + '-' + pad(d.getMonth() + 1); break; }
      case 'cal-day': ui.calDay = el.dataset.date; break;
      case 'cal-cat': { const n = el.dataset.cat; if (n === '전체') ui.calSel = []; else { ui.calSel = ui.calSel.includes(n) ? ui.calSel.filter((x) => x !== n) : ui.calSel.concat(n); if (ui.calSel.length === cats().length) ui.calSel = []; } break; }
      case 'todo-view': ui.todoView = el.dataset.view; break;
      case 'home-todo': ui.homeTodo = el.dataset.r; break;
      case 'home-todo-all': { const r = ui.homeTodo || '오늘'; ui.todoView = r === '이번 주' ? '주간' : r === '이번 달' ? '월간' : '날짜별'; if (r === '이번 주') ui.todoWeek = weekStart(today()); if (r === '이번 달') ui.todoMonth = today().slice(0, 7); location.hash = '#todo'; break; }
      case 'todo-week': { const st = Number(el.dataset.step); const cur = ui.todoWeek || weekStart(today()); ui.todoWeek = st === 0 ? weekStart(today()) : addDays(cur, st * 7); break; }
      case 'todo-month': { const st = Number(el.dataset.step); ui.todoMonth = st === 0 ? today().slice(0, 7) : addMonths(ui.todoMonth, st); break; }
      case 'todo-day': { const st = Number(el.dataset.step); ui.todoDay = st === 0 ? today() : addDays(ui.todoDay, st); break; }
      case 'todo-toggle': { const x = find(db.todos); const o = el.dataset.occ; if (o && isRep(x)) { x.doneOn = Object.assign({}, x.doneOn); if (x.doneOn[o]) delete x.doneOn[o]; else x.doneOn[o] = true; } else { x.done = !x.done; if (x.done) x.doneAt = today(); else delete x.doneAt; } save(); break; }
      case 'todo-edit': todoSheet(find(db.todos), null, el.dataset.occ); return;
      case 'todo-move': moveTodo('move', el.dataset.to); return;
      case 'search-kind': ui.sKind = el.dataset.kind; document.querySelectorAll('[data-act=search-kind]').forEach((b) => b.setAttribute('aria-pressed', b === el)); { const box = document.getElementById('search-res'); if (box) { box.innerHTML = searchResults(); liftPunct(box); } } return;
      case 'search-diary': ui.diaryDay = el.dataset.date; location.hash = '#diary'; return;
      case 'wx-set': wxSheet(); return;
      case 'wx-retry': wxFail = false; paintWx(); return;
      case 'wx-find': wxFind(); return;
      case 'wx-pick': setWx(el.dataset.name, el.dataset.lat, el.dataset.lon); return;
      case 'wx-here': {
        if (!navigator.geolocation) { alert('이 기기에서는 위치를 사용할 수 없습니다.'); return; }
        el.disabled = true; el.textContent = '위치 확인 중…';
        navigator.geolocation.getCurrentPosition((pos) => { const la = pos.coords.latitude.toFixed(4), lo = pos.coords.longitude.toFixed(4); wxPlaceName(la, lo).then((nm) => setWx(nm, la, lo)); }, () => { el.disabled = false; el.textContent = '현재 위치 사용'; alert('위치를 사용할 수 없습니다. 지역 이름으로 검색하세요.'); }, { timeout: 10000, maximumAge: 600000 });
        return;
      }
      case 'notify-on': {
        if (!canNotify()) return;
        el.disabled = true;
        Notification.requestPermission().then(async (perm) => {
          if (perm !== 'granted') { render(); return; }
          prefs.notify = true; prefs.lastCheck = Date.now(); savePrefs();
          if (cloud().state === 'signedIn' && pushHealth && pushHealth.publicKey) {
            try { await pushRegister(); toast('lune이 닫혀 있어도 알림을 받습니다'); } catch (e) { toast('현재는 lune이 열려 있을 때만 알림을 받습니다'); }
          } else notify('lune 알림이 켜졌습니다', '일정과 할 일 시간에 알림을 보냅니다.', 'lune-on');
          render();
        });
        return;
      }
      case 'push-on': el.disabled = true; el.textContent = '연결하는 중…'; pushRegister().then(() => toast('lune이 닫혀 있어도 알림을 받습니다')).catch((e) => alert(e.message || '연결하지 못했습니다.')).finally(render); return;
      case 'notify-off': {
        prefs.notify = false; const id = prefs.push && prefs.push.id; prefs.push = null; savePrefs();
        if (id) { pushCall('/disable', { id }).catch(() => {}); swReady().then((reg) => reg.pushManager.getSubscription()).then((sub) => sub && sub.unsubscribe()).catch(() => {}); }
        break;
      }
      case 'notify-test':
        if (pushOn()) { pushCall('/test', { id: prefs.push.id }).then(() => toast('서버에서 알림을 보냈습니다')).catch((e) => alert(e.message)); return; }
        notify('lune 알림 확인', '알림은 이렇게 표시됩니다.', 'lune-test'); return;
      case 'date-clear': { const d = sheetForm.querySelector('input[name=date]'); if (d) d.value = ''; const due = sheetForm.querySelector('input[name=due]'); if (due && !due.value) { due.focus(); try { due.showPicker(); } catch (e) { /* 휴대폰은 눌러서 열어요 */ } } return; }
      case 'sub-add': addSubLine(); return;
      case 'pk-kind': { const i = sheetForm.querySelector('input[name=pkind]'); if (i) i.value = el.dataset.k; kindSync(); return; }
      case 'pk-step': {
        const wk = el.dataset.k === 'week'; const i = sheetForm.querySelector(wk ? 'input[name=pkw]' : 'input[name=pkm]'); if (!i) return;
        i.value = wk ? addDays(i.value, 7 * Number(el.dataset.d)) : addMonths(i.value, Number(el.dataset.d));
        const t = document.getElementById(wk ? 'pk-week-text' : 'pk-month-text'); if (t) { t.textContent = wk ? weekLabel(i.value) : monthLabel(i.value); liftPunct(t); }
        return;
      }
      case 'sub-x': el.closest('.sub-line').remove(); return;
      case 'sub-toggle': { const x = find(db.todos); const sb = subs(x).find((k) => k.id === el.dataset.sid); if (!sb) return; const o = el.dataset.occ; if (o && isRep(x)) { x.subOn = Object.assign({}, x.subOn); const m = x.subOn[o] = Object.assign({}, x.subOn[o]); if (m[sb.id]) delete m[sb.id]; else m[sb.id] = true; } else sb.done = !sb.done; save(); break; }
      case 'occ-skip': { const x = sheetCtx && sheetCtx.item; const o = sheetCtx && sheetCtx.occ; if (!x || !o) return; x.skip = (x.skip || []).filter((d) => d !== o).concat(o); if (x.doneOn) delete x.doneOn[o]; save(); sheet.close(); break; }
      case 'todo-new': if (el.dataset.date) ui.todoDay = el.dataset.date; todoSheet(null, el.dataset.period ? { period: el.dataset.period, pk: el.dataset.pk } : null); return;
      case 'routine-tick': { const t = el.dataset.date || today(); const m = db.routineLog[t] = db.routineLog[t] || {}; m[id] = !m[id]; save(); break; }
      case 'tl-day': { const st = Number(el.dataset.step); ui.tlDay = st === 0 ? today() : addDays(ui.tlDay || today(), st); tlJump = true; break; }
      case 'tl-view': ui.tlView = el.dataset.view; tlJump = true; break;
      case 'routine-edit': routineSheet(find(db.routines)); return;
      case 'mood': { const d = ui.diaryDay; db.diary[d] = Object.assign(db.diary[d] || {}, readDiary(), { mood: el.dataset.mood }); save(); break; }
      case 'diary-open': saveDiary(); ui.diaryDay = el.dataset.date; window.scrollTo(0, 0); break;
      case 'diary-today': saveDiary(); ui.diaryDay = today(); break;
      case 'export': exportData(); return;
      case 'photo-del': { const d = ui.diaryDay; if (!confirm('이 사진을 삭제하시겠습니까?')) return; phGet(d).then((list) => { list.splice(Number(el.dataset.i), 1); return phPut(d, list); }).then(() => render()); return; }
      case 'photo-big': el.classList.toggle('big'); return;
      case 'cat-edit': catSheet(Number(el.dataset.i), el.dataset.kind); return;
      case 'cat-new': catSheet(null, el.dataset.kind); return;
      case 'login-mode': ui.loginMode = el.dataset.mode; if (window.luneCloud) { window.luneCloud.error = ''; } break;
      case 'verify-check': el.disabled = true; cloud().checkVerified().then((ok) => { if (ok) location.hash = '#today'; else render(); }); return;
      case 'verify-resend': el.disabled = true; cloud().resend().then(render); return;
      case 'verify-other': cloud().signOut().then(() => { ui.loginMode = '로그인'; render(); }); return;
      case 'skip-login': localStorage.setItem('lune:local', '1'); location.hash = '#today'; break;
      case 'go-login': localStorage.removeItem('lune:local'); location.hash = '#login'; break;
      case 'logout': if (!confirm('로그아웃하시겠습니까? 이 기기의 기록은 유지됩니다.')) return; localStorage.removeItem('lune:local'); cloud().signOut(); return;
      default: return;
    }
    render();
  });
  fab.addEventListener('click', () => {
    const t = tab();
    if (t === 'todo') todoSheet(null, ui.todoView === '주간' ? { period: 'week', pk: ui.todoWeek || weekStart(today()) } : ui.todoView === '월간' ? { period: 'month', pk: ui.todoMonth } : null); else if (t === 'routine') routineSheet(); else eventSheet(null, t === 'calendar' ? ui.calDay : ui.picked);
  });

  // 일기 저장
  function readDiary() { const f = document.getElementById('diary-form'); return f ? { body: f.body.value } : {}; }
  document.addEventListener('submit', (ev) => {
    if (ev.target.id === 'login-form') {
      ev.preventDefault();
      const f = ev.target; const b = f.querySelector('button[type=submit]'); const up = f.dataset.mode === 'up';
      const fe = f.elements;
      if (up && fe.password.value !== fe.password2.value) { cloud().error = '비밀번호가 일치하지 않습니다.'; render(); return; }
      b.disabled = true; b.textContent = up ? '가입 중…' : '로그인 중…';
      const email = fe.email.value.trim();
      (up ? cloud().signUp(email, fe.password.value) : cloud().signIn(email, fe.password.value)).then((ok) => { if (ok && !up) location.hash = '#today'; else render(); });
      return;
    }
    if (ev.target.id !== 'diary-form') return;
    ev.preventDefault();
    saveDiary();
  });
  // 일기는 쓰는 대로 저장돼요 (멈추고 1초 뒤, 칸을 벗어날 때, 앱을 닫을 때)
  let diaryTimer = null;
  function saveDiary() {
    clearTimeout(diaryTimer); diaryTimer = null;
    const f = document.getElementById('diary-form'); if (!f) return;
    const d = ui.diaryDay; const v = readDiary();
    const cur = db.diary[d] || {};
    if ((cur.body || '') === v.body) return;
    if (!v.body.trim() && !cur.title && !cur.mood && !cur.ph) delete db.diary[d]; else db.diary[d] = Object.assign(cur, v);
    save();
    const h = document.getElementById('d-saved'); if (h) h.textContent = '저장됨';
  }
  function growDiary(ta) { if (!ta) return; ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
  document.addEventListener('input', (ev) => {
    if (ev.target.name !== 'body' || !ev.target.closest('#diary-form')) return;
    document.getElementById('d-count').textContent = ev.target.value.length + '자';
    const h = document.getElementById('d-saved'); if (h) h.textContent = '';
    growDiary(ev.target);
    clearTimeout(diaryTimer); diaryTimer = setTimeout(saveDiary, 1000);
  });
  document.addEventListener('focusout', (ev) => { if (ev.target.name === 'body' && ev.target.closest('#diary-form')) saveDiary(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveDiary(); });
  window.addEventListener('pagehide', saveDiary);

  // 주간 달력을 옆으로 밀면 지난주·다음 주로 가요
  let swipeX = null, swipeY = null;
  document.addEventListener('touchstart', (ev) => { if (!ev.target.closest('#week-strip')) { swipeX = null; return; } swipeX = ev.touches[0].clientX; swipeY = ev.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', (ev) => {
    if (swipeX == null) return;
    const dx = ev.changedTouches[0].clientX - swipeX, dy = ev.changedTouches[0].clientY - swipeY; swipeX = null;
    if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return;
    ui.weekOf = addDays(weekStart(ui.weekOf || ui.picked), dx < 0 ? 7 : -7); render();
  }, { passive: true });

  // ---------- 사진 (기기에만 저장, 동기화하지 않아요) ----------
  function phDb() {
    return new Promise((res, rej) => { const r = indexedDB.open('lune-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('days', { keyPath: 'date' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(new Error('이 기기에서 사진 저장소를 열 수 없습니다.')); });
  }
  async function phGet(date) {
    const x = await phDb();
    try { return await new Promise((res, rej) => { const q = x.transaction('days').objectStore('days').get(date); q.onsuccess = () => res((q.result && q.result.photos) || []); q.onerror = () => rej(q.error); }); } finally { x.close(); }
  }
  async function phPut(date, photos) {
    const x = await phDb();
    try { await new Promise((res, rej) => { const tx = x.transaction('days', 'readwrite'); const st = tx.objectStore('days'); if (photos.length) st.put({ date, photos }); else st.delete(date); tx.oncomplete = res; tx.onerror = tx.onabort = () => rej(tx.error); }); } finally { x.close(); }
    const e = db.diary[date] || (photos.length ? (db.diary[date] = { title: '', body: '', mood: '' }) : null);
    if (e) { if (photos.length) e.ph = photos.length; else delete e.ph; save(); }
  }
  function paintPhotos() {
    const box = document.getElementById('diary-photos'); if (!box) return;
    const d = box.dataset.date;
    phGet(d).then((list) => {
      if (box.dataset.date !== ui.diaryDay) return;
      box.innerHTML = list.map((src, i) => `<div class="photo"><button type="button" class="photo-img" data-act="photo-big" aria-label="사진 크게 보기"><img src="${src}" alt=""></button><button type="button" class="photo-x" data-act="photo-del" data-i="${i}" aria-label="사진 삭제">×</button></div>`).join('');
    }).catch(() => {});
  }
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => { try { const k = Math.min(1, 1600 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.85)); } catch (e) { rej(e); } finally { URL.revokeObjectURL(url); } };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('읽을 수 없는 사진입니다.')); };
      img.src = url;
    });
  }
  async function addPhotos(date, files) {
    const add = []; let bad = 0;
    for (const f of files) { try { add.push(await shrink(f)); } catch (e) { bad++; } }
    if (add.length) await phPut(date, (await phGet(date)).concat(add));
    if (bad) alert('사진 ' + bad + '장은 열 수 없어 제외했습니다.');
    render();
  }
  // 백업
  function exportData() {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lune-백업-' + today() + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  document.addEventListener('change', (ev) => {
    const j = ev.target.dataset && ev.target.dataset.jump;
    if (j && /^\d{4}-\d{2}-\d{2}$/.test(ev.target.value)) { if (j === 'diaryDay') saveDiary(); ui[j] = ev.target.value; if (j === 'picked') ui.weekOf = ev.target.value; if (j === 'tlDay') tlJump = true; render(); return; }
    if (ev.target.dataset && ev.target.dataset.move) { moveTodo(ev.target.dataset.move, ev.target.value); return; }
    if (ev.target.id === 'photo-pick' && ev.target.files.length) { addPhotos(ui.diaryDay, [...ev.target.files]); return; }
    if (ev.target.id !== 'import' || !ev.target.files[0]) return;
    ev.target.files[0].text().then((txt) => {
      const d = JSON.parse(txt);
      if (!d || !Array.isArray(d.events)) throw new Error('bad');
      if (!confirm('현재 기록을 백업 파일 내용으로 바꾸시겠습니까?')) return;
      db = Object.assign(blank(), d); if (!(Array.isArray(d.todoCats) && d.todoCats.length)) { delete db.todoCats; splitCats(db); } migrateBag(db); save(); location.hash = '#today'; render();
    }).catch(() => alert('이 파일은 불러올 수 없습니다.'));
  });

  // 날짜가 바뀌면 다시 그리기
  let lastDay = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== lastDay) { lastDay = today(); ui.picked = lastDay; ui.diaryDay = lastDay; render(); } });

  // ---------- 동기화용 ----------
  function mergeData(remote, local) {
    const out = blank();
    const deleted = Object.assign({}, remote.deleted || {}, local.deleted || {});
    out.deleted = deleted;
    for (const key of ['events', 'todos', 'bag', 'routines']) {
      const map = new Map();
      (remote[key] || []).forEach((x) => x && map.set(x.id, x));
      (local[key] || []).forEach((x) => { if (!x) return; const r = map.get(x.id); if (!r || (x.u || 0) >= (r.u || 0)) map.set(x.id, x); });
      out[key] = [...map.values()].filter((x) => !deleted[x.id]);
    }
    const bd = {};
    for (const src of [remote.bagDays || {}, local.bagDays || {}]) for (const [d, list] of Object.entries(src)) {
      const m = new Map((bd[d] || []).map((b) => [b.id, b]));
      (Array.isArray(list) ? list : []).forEach((b) => b && m.set(b.id, b));
      bd[d] = [...m.values()].filter((b) => !deleted[b.id]);
      if (!bd[d].length) delete bd[d];
    }
    out.bagDays = bd;
    for (const key of ['bagDone', 'routineLog']) {
      const m = {};
      for (const src of [remote[key] || {}, local[key] || {}]) for (const [d, v] of Object.entries(src)) m[d] = Object.assign({}, m[d] || {}, v);
      out[key] = m;
    }
    out.diary = Object.assign({}, remote.diary || {});
    for (const [d, e] of Object.entries(local.diary || {})) { const r = out.diary[d]; if (!r || !e || (e.u || 0) >= (r.u || 0)) out.diary[d] = e; }
    // 카테고리 목록은 더 나중에 고친 쪽을 그대로 써요 (합치면 지운 카테고리가 되살아나요)
    const lr = local.catRev || 0, rr = remote.catRev || 0;
    if (lr !== rr) {
      const w = lr > rr ? local : remote;
      out.categories = Array.isArray(w.categories) && w.categories.length ? w.categories : DEFAULT_CATS.map((c) => Object.assign({}, c));
      if (Array.isArray(w.todoCats) && w.todoCats.length) out.todoCats = w.todoCats; else { delete out.todoCats; splitCats(out); }
      out.catRev = Math.max(lr, rr);
      out.catFix = w.catFix || 0;
    } else {
      const cm = new Map();
      [...(remote.categories || []), ...(local.categories || [])].forEach((c) => c && c.name && cm.set(c.name, c));
      out.categories = cm.size ? [...cm.values()] : DEFAULT_CATS.map((c) => Object.assign({}, c));
      const tm = new Map();
      [...(remote.todoCats || []), ...(local.todoCats || [])].forEach((c) => c && c.name && tm.set(c.name, c));
      if (tm.size) out.todoCats = [...tm.values()]; else { delete out.todoCats; splitCats(out); }
      out.catRev = lr; out.catFix = Math.max(local.catFix || 0, remote.catFix || 0);
    }
    migrateBag(out);
    return out;
  }
  // 하루결의 일정 카테고리·할 일 카테고리 목록을 보고, 지금 기록의 카테고리를 제자리로 나눠요
  function fixCats(s) {
    const isHex = (c) => /^#[0-9a-fA-F]{6}$/.test(c || '');
    const evList = (Array.isArray(s.eventCategories) ? s.eventCategories : []).filter((c) => c && c.name);
    const secs = (Array.isArray(s.sections) ? s.sections : []).map((n) => (typeof n === 'string' ? n : n && n.name)).filter(Boolean);
    const sc = s.sectionColors && typeof s.sectionColors === 'object' ? s.sectionColors : {};
    const PAL = ['#527d91', '#9775a1', '#a57b38', '#578371', '#aa6b73'];
    const tDef = String(s.todoDefaultSectionName || '').trim() || '기본';
    const evNames = new Set(evList.map((c) => c.name));
    const tNames = new Set(secs.concat(tDef));
    const all = new Map([...cats(), ...tcats()].map((c) => [c.name, c]));
    const evUsed = new Set(db.events.map((x) => x.cat).concat(db.routines.map((x) => x.cat)));
    const tUsed = new Set(db.todos.map((x) => x.cat));
    const ev = [], seenE = new Set();
    const addE = (n, col) => { if (!n || seenE.has(n)) return; seenE.add(n); ev.push({ name: n, color: isHex(col) ? col : okColor((all.get(n) || {}).color) }); };
    evList.forEach((c) => addE(c.name, c.color));
    cats().forEach((c) => { if (evUsed.has(c.name) || (!tNames.has(c.name) && !tUsed.has(c.name))) addE(c.name, c.color); });
    [...evUsed].forEach((n) => addE(n));
    const td = [], seenT = new Set();
    const addT = (n) => { if (!n || seenT.has(n)) return; seenT.add(n); const col = isHex(sc[n]) ? sc[n] : n === tDef && isHex(s.todoDefaultSectionColor) ? s.todoDefaultSectionColor : secs.includes(n) ? PAL[secs.indexOf(n) % 5] : okColor((all.get(n) || {}).color); td.push({ name: n, color: col }); };
    secs.forEach(addT);
    if (tUsed.has(tDef)) addT(tDef);
    tcats().forEach((c) => { if (!evNames.has(c.name) || tUsed.has(c.name)) addT(c.name); });
    [...tUsed].forEach(addT);
    db.categories = ev.length ? ev : DEFAULT_CATS.map((c) => Object.assign({}, c));
    db.todoCats = td.length ? td : DEFAULT_TCATS.map((c) => Object.assign({}, c));
    db.catRev = Date.now(); db.catFix = 1;
    save(); render();
    return { events: db.categories.length, todos: db.todoCats.length };
  }
  window.luneApp = {
    fixCats,
    get: () => JSON.parse(JSON.stringify(db)),
    replace: (data, notify) => { db = Object.assign(blank(), data); migrateBag(db); remember(db); if (!(Array.isArray(data.todoCats) && data.todoCats.length)) { delete db.todoCats; splitCats(db); } unseed(db); save(notify !== false && notify); const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest('#diary-form'); if (!sheet.open && !typing) render(); },
    merge: mergeData
  };
  window.addEventListener('lune-cloud', () => { if (!sheet.open) render(); });

  render();
})();
