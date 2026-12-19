(() => {
  'use strict';

  // ---------- 기본 데이터 ----------
  const DEFAULT_CATS = [
    { name: '기본', color: '#7A7D92' }, { name: '약속', color: '#B0335E' }, { name: '알바', color: '#2C8A67' },
    { name: '동아리', color: '#2A8494' }, { name: 'OTK', color: '#7B4BA8' }, { name: '강의', color: '#3A5694' }
  ];
  const DEFAULT_TCATS = [{ name: '기본', color: '#7A7D92' }];
  const cats = () => (db.categories && db.categories.length ? db.categories : DEFAULT_CATS);
  const tcats = () => (db.todoCats && db.todoCats.length ? db.todoCats : DEFAULT_TCATS);
  const catKey = (n) => { const i = cats().findIndex((c) => c.name === n); return 'k' + (i < 0 ? 0 : i); };
  const catList = (kind) => (kind === 't' ? tcats() : cats());
  const okColor = (c) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#7A7D92');
  function paintCats() {
    let el = document.getElementById('cat-style');
    if (!el) { el = document.createElement('style'); el.id = 'cat-style'; document.head.appendChild(el); }
    const rule = (k, c) => `.c-${k}{--cdot:${c};--cbg:color-mix(in srgb, ${c} 17%, var(--surface));--cfg:color-mix(in srgb, ${c} 70%, var(--ink))}`;
    el.textContent = cats().map((c, i) => rule('k' + i, okColor(c.color))).join('') + tcats().map((c, i) => rule('t' + i, okColor(c.color))).join('') + QUADS.map((q, i) => rule('q' + i, q.color)).join('');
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

  // ---------- 저장 ----------
  const blank = () => ({ categories: DEFAULT_CATS.map((c) => Object.assign({}, c)), todoCats: DEFAULT_TCATS.map((c) => Object.assign({}, c)), events: [], todos: [], bag: [], bagDays: {}, bagDone: {}, routines: [], routineLog: {}, diary: {}, deleted: {} });
  let db = load();
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); const v = d ? Object.assign(blank(), d) : blank(); if (!Array.isArray(v.categories) || !v.categories.length) v.categories = blank().categories; if (d && !(Array.isArray(d.todoCats) && d.todoCats.length)) delete v.todoCats; splitCats(v); migrateBag(v); return v; }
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
  function save(notify = true) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { alert('저장 공간이 부족해서 저장하지 못했어요.'); } if (notify) window.dispatchEvent(new CustomEvent('lune-saved')); }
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
  const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const PEN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';

  // ---------- 화면 상태 ----------
  const ui = { picked: today(), calMonth: today().slice(0, 7), calDay: today(), calSel: [], todoView: '매트릭스', todoDay: today(), diaryDay: today() };
  const app = document.getElementById('app');
  const fab = document.getElementById('fab');
  const tab = () => (location.hash.replace('#', '') || 'today');

  // 며칠짜리 일정은 date부터 endDate까지 날마다 보여요
  const evEnd = (e) => (e.endDate && e.endDate > e.date ? e.endDate : e.date);
  const isMulti = (e) => evEnd(e) !== e.date;
  const eventsOn = (date) => db.events.filter((e) => e.date <= date && evEnd(e) >= date).sort((a, b) => (isMulti(b) - isMulti(a)) || (a.start || '').localeCompare(b.start || ''));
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
    const left = db.todos.filter((x) => !x.done).length;
    return `
      <header class="head">
        <div>${dateJump('picked', sel, 'head-date', true)}<h1>${rel(sel) || shortDate(sel)}</h1></div>
        <div class="head-actions">${sel !== t ? '<button class="btn ghost back-today" data-act="pick" data-date="' + t + '" style="height:40px">오늘로</button>' : ''}<a class="icon-btn" href="#settings" aria-label="설정"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></a></div>
      </header>
      <div class="week-nav">
      <button class="icon-btn week-step" data-act="week" data-step="-1" aria-label="지난주"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="week" id="week-strip">
        ${days.map((d) => {
          const has = eventsOn(d)[0];
          return `<button class="day ${HOLIDAYS[d] ? 'hol-day' : ''}" data-act="pick" data-date="${d}" aria-pressed="${d === sel}" aria-label="${esc(label(d))}${HOLIDAYS[d] ? ', ' + HOLIDAYS[d] : ''}">
            <small>${WD[parse(d).getDay()]}</small><b>${parse(d).getDate()}</b>
            <span class="dot ${has ? 'c-' + catKey(has.cat) : ''}" style="${has ? '' : 'background:transparent'}"></span></button>`;
        }).join('')}
      </div>
      <button class="icon-btn week-step" data-act="week" data-step="1" aria-label="다음 주"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      ${days.includes(sel) ? '' : `<p class="week-range">${esc(shortDate(ws))} – ${esc(shortDate(addDays(ws, 6)))}</p>`}
      <section class="card section">
        <div class="row"><div class="bag-title"><h2>가방 속</h2>${bagList.length ? `<span class="muted">${packed}/${bagList.length} 챙김</span>` : ''}</div>${bagList.length ? '<button class="link-btn" data-act="bag-manage">목록 고치기</button>' : ''}</div>
        <div class="bag">
          ${bagList.map((b) => `<button class="bag-item" data-act="bag" data-id="${b.id}" aria-pressed="${!!bagDone[b.id]}">${bagDone[b.id] ? CHECK : ''}${esc(b.name)}</button>`).join('')}
          <button class="bag-item bag-add" data-act="bag-new">+ 챙길 것</button>
        </div>
      </section>
      <section class="section">
        <div class="row"><h2>${rel(sel) ? rel(sel) + ' 일정' : esc(shortDate(sel)) + ' 일정'}</h2><a class="link-btn" href="#calendar">캘린더에서 보기</a></div>
        ${HOLIDAYS[sel] ? `<p class="hol-line">${esc(HOLIDAYS[sel])}</p>` : ''}
        ${evs.length ? evs.map(eventCard).join('') : '<p class="empty">일정이 없어요. 아래 + 로 추가해 보세요.</p>'}
        ${left ? `<a class="link-btn" href="#todo">남은 할 일 ${left}개 보기</a>` : ''}
      </section>`;
  }
  function eventCard(e) {
    return `<button class="event" data-act="event-edit" data-id="${e.id}">
      <div class="time"><b>${esc(isMulti(e) ? '여러 날' : e.start || '종일')}</b><span>${esc(isMulti(e) ? '' : e.end || '')}</span></div>
      <div class="bar"></div>
      <div class="body"><div class="title">${esc(e.title)}</div>
        <div class="meta"><span class="chip c-${catKey(e.cat)}">${esc(e.cat)}</span>${isMulti(e) ? `<span>${esc(spanText(e))}</span>` : ''}${e.place ? `<span>${esc(e.place)}</span>` : ''}</div></div>
    </button>`;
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
    const multi = db.events.filter((e) => isMulti(e) && pass(e)).sort((a, b) => a.date.localeCompare(b.date) || evEnd(b).localeCompare(evEnd(a)));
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
      const dots = eventsOn(d).filter((e) => pass(e) && !isMulti(e)).slice(0, 3).map((e) => `<span class="dot c-${catKey(e.cat)}"></span>`).join('');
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
        ${['전체', ...cats().map((c) => c.name)].map((n) => `<button class="pill ${n === '전체' ? '' : 'c-' + catKey(n)}" data-act="cal-cat" data-cat="${esc(n)}" aria-pressed="${n === '전체' ? !ui.calSel.length : ui.calSel.includes(n)}">${n === '전체' ? '' : '<span class="dot"></span>'}${esc(n)}</button>`).join('')}
      </div>
      <div class="cal">
        <div class="cal-head"><span class="sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="sat">토</span></div>
        <div class="cal-grid">${cells}</div>
      </div>
      <section class="section">
        <h2>${esc(label(ui.calDay))}${rel(ui.calDay) ? ' · ' + rel(ui.calDay) : ''}</h2>
        ${HOLIDAYS[ui.calDay] ? `<p class="hol-line">${esc(HOLIDAYS[ui.calDay])}</p>` : ''}
        ${list.length ? list.map((e) => `<button class="mini" data-act="event-edit" data-id="${e.id}"><span class="dot c-${catKey(e.cat)}"></span><span class="t">${esc(isMulti(e) ? spanText(e) : e.start ? e.start + (e.end ? ' – ' + e.end : '') : '종일')}</span><span class="n">${esc(e.title)}</span><span class="chip c-${catKey(e.cat)}">${esc(e.cat)}</span></button>`).join('') : '<p class="empty">이날은 일정이 없어요.</p>'}
      </section>`;
  }

  // ---------- 투두 ----------
  const md = (d) => { const x = parse(d); return (x.getMonth() + 1) + '/' + x.getDate(); };
  const todoDay = (x) => x.date || x.due || '';
  const onDay = (x, d) => x.date === d || (!x.date && x.due === d);
  const overdue = (x) => !x.done && !x.rep && todoDay(x) && todoDay(x) < today();
  function todoMeta(x, d) {
    const bits = [];
    if (overdue(x) && todoDay(x) !== d) bits.push(`<span style="color:var(--sun)">${md(todoDay(x))}부터 밀림</span>`);
    else if (x.date && d && x.date !== d) bits.push(md(x.date));
    if (x.due && x.due !== x.date) bits.push((x.due < today() && !x.done ? '<span style="color:var(--sun)">마감 ' + md(x.due) + ' 지남</span>' : '마감 ' + md(x.due)));
    if (x.time) bits.push(esc(x.time));
    return bits.length ? `<span class="todo-meta">${bits.join(' · ')}</span>` : '';
  }
  function todoRow(x, d) {
    return `<div class="todo-wrap todo-row ${x.done ? 'done' : ''}"><button class="todo-tick" data-act="todo-toggle" data-id="${x.id}" aria-pressed="${!!x.done}" aria-label="${esc(x.title)} ${x.done ? '안 한 걸로 돌리기' : '끝냈어요'}"><span class="check">${CHECK}</span></button><button class="txt" data-act="todo-edit" data-id="${x.id}">${esc(x.title)}${todoMeta(x, d)}</button></div>`;
  }
  const leftText = (xs) => { const n = xs.filter((x) => !x.done).length; return xs.length ? (n ? n + '개 남음' : '다 했어요') : ''; };
  function dayTodos(d) {
    const list = db.todos.filter((x) => onDay(x, d));
    if (d === today()) db.todos.forEach((x) => { if (overdue(x) && !list.includes(x)) list.push(x); });
    return list.sort((a, b) => (a.done - b.done) || (a.time || '99').localeCompare(b.time || '99'));
  }
  function viewTodo() {
    const d = ui.todoDay;
    const items = dayTodos(d);
    const quad = (qi) => {
      const q = QUADS[qi]; const its = items.filter((x) => (x.quad || 0) === qi);
      return `<div class="quad c-q${qi}">
        <div class="row" style="align-items:flex-start"><div class="q-title">${q.title.replace(/i/g, '<span class="fat-i">i</span>')}</div><span class="q-left">${leftText(its)}</span></div>
        <div>${its.map((x) => todoRow(x, d)).join('')}</div>
        <button class="q-add" data-act="todo-new" data-quad="${qi}">+ 추가</button>
      </div>`;
    };
    let body;
    if (ui.todoView === '매트릭스') body = `
      <div class="matrix">
        <span></span><span class="axis">긴급함</span><span class="axis">긴급하지 않음</span>
        <span class="axis v">중요함</span>${quad(0)}${quad(1)}
        <span class="axis v">중요하지 않음</span>${quad(2)}${quad(3)}
      </div>`;
    else if (ui.todoView === '시간대') body = `
      <div class="section">${SLOTS.map((s) => {
        const its = items.filter((x) => slotOf(x) === s.name);
        return `<div class="card slot">
          <div class="slot-head"><span class="slot-ico"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${s.icon}"/></svg></span>
          <div><b style="font-size:15px">${s.name}</b><div class="muted" style="font-size:12px">${s.range}</div></div><span class="muted" style="margin-left:auto">${leftText(its)}</span></div>
          ${its.length ? its.map((x) => todoRow(x, d)).join('') : '<p class="muted" style="margin:4px 0">아직 없어요.</p>'}
        </div>`;
      }).join('')}</div>`;
    else {
      const t = today();
      const late = db.todos.filter(overdue);
      const dated = db.todos.filter((x) => todoDay(x) && todoDay(x) >= t);
      const days = [...new Set(dated.map(todoDay))].sort();
      const none = db.todos.filter((x) => !todoDay(x) && !x.done);
      const group = (title, its) => its.length ? `<div class="card slot"><div class="row" style="margin-bottom:4px"><b style="font-size:15px">${title}</b><span class="muted">${leftText(its)}</span></div>${its.map((x) => todoRow(x, '')).join('')}</div>` : '';
      body = `<div class="section">
        ${group('밀린 할 일', late)}
        ${days.map((k) => group(label(k), dated.filter((x) => todoDay(x) === k))).join('')}
        ${group('날짜 없음', none)}
        ${late.length || days.length || none.length ? '' : '<p class="empty">할 일이 없어요.</p>'}
      </div>`;
    }
    const doneAny = db.todos.some((x) => x.done);
    return `
      <header class="head"><div><h1>할 일</h1></div></header>
      <div class="seg" style="grid-template-columns:repeat(3, minmax(0, 1fr))">${['매트릭스', '시간대', '날짜별'].map((n) => `<button data-act="todo-view" data-view="${n}" aria-pressed="${ui.todoView === n}">${n}</button>`).join('')}</div>
      ${ui.todoView === '날짜별' ? '' : `<div class="day-nav">
        <button class="icon-btn" data-act="todo-day" data-step="-1" aria-label="전날"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        ${dateJump('todoDay', d, 'day-label', true)}
        <button class="icon-btn" data-act="todo-day" data-step="1" aria-label="다음 날"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>${d !== today() ? '<button class="link-btn back-today" data-act="todo-day" data-step="0">오늘로 돌아가기</button>' : ''}`}
      ${body}
      ${doneAny ? '<button class="link-btn" data-act="todo-clear" style="align-self:center">끝낸 일 지우기</button>' : ''}`;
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
  function viewRoutine() {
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
      <header class="head"><div><p>이번 주</p><h1>루틴</h1></div></header>
      <div class="card ring-card">
        <div class="ring"><svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label="이번 주 달성률 ${Math.round(ratio * 100)}퍼센트"><circle cx="44" cy="44" r="38" fill="none" stroke="var(--soft)" stroke-width="8"/>${ratio > 0 ? `<circle cx="44" cy="44" r="38" fill="none" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(c * ratio).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 44 44)"/>` : ''}</svg><b>${Math.round(ratio * 100)}%</b></div>
        <div><div style="font-size:15px;font-weight:700">이번 주 달성률</div><div class="muted" style="line-height:1.5">오늘 할 루틴 ${dueToday.length}개 중 ${todayDone}개 했어요.</div></div>
      </div>
      <section class="section">
        <div class="row"><h2>루틴</h2></div>
        ${db.routines.length ? db.routines.map((r) => {
          const on = doneOn(r, t); const due = dueOn(r, t);
          return `<div class="card routine c-${catKey(r.cat)}">
            <div class="routine-top"><button class="name" data-act="routine-edit" data-id="${r.id}"><b>${esc(r.name)}</b><span>${esc(freqText(r) + progress(r) + (r.when ? ' · ' + r.when : ''))}</span></button>
            <button class="tick" data-act="routine-tick" data-id="${r.id}" aria-pressed="${on}" aria-label="${esc(r.name)} 오늘 완료"${due || on ? '' : ' style="opacity:.45"'}>${CHECK.replace('width="14" height="14"', 'width="18" height="18"')}</button></div>
            <div class="week-dots">${days.map((d) => `<div><i class="${doneOn(r, d) ? 'on' : ''} ${d === t ? 'today' : ''} ${d > t ? 'future' : ''} ${dueOn(r, d) ? '' : 'rest'}"></i>${WD[parse(d).getDay()]}</div>`).join('')}</div>
          </div>`;
        }).join('') : '<p class="empty">반복해서 하고 싶은 일을 + 로 추가해 보세요.</p>'}
      </section>`;
  }

  // ---------- 일기 ----------
  function viewDiary() {
    const d = ui.diaryDay;
    const e = db.diary[d] || {};
    const past = Object.keys(db.diary).filter((k) => k !== d).sort().reverse().slice(0, 10);
    const moodColor = (n) => (MOODS.find((m) => m[0] === n) || [, 'transparent'])[1];
    return `
      <header class="head"><div>${dateJump('diaryDay', d, 'head-date')}<h1>일기</h1></div>
        ${d !== today() ? '<div class="head-actions"><button class="btn ghost" data-act="diary-today" style="height:40px">오늘로</button></div>' : ''}</header>
      <div class="section">
        <p class="muted" style="margin:0">오늘 기분은 어땠어요?</p>
        <div class="moods">${MOODS.map(([n, col]) => `<button class="mood" data-act="mood" data-mood="${n}" aria-pressed="${e.mood === n}"><i style="background:${col}"></i>${n}</button>`).join('')}</div>
      </div>
      <form class="card diary-card" id="diary-form">
        ${e.title ? `<p class="diary-head">${esc(e.title)}</p>` : ''}
        <textarea name="body" aria-label="일기 내용" placeholder="오늘 있었던 일을 적어 보세요">${esc(e.body || '')}</textarea>
        <div class="photo-strip" id="diary-photos" data-date="${d}"></div>
        <label class="bag-item bag-add photo-add">+ 사진 넣기<input type="file" accept="image/*" multiple id="photo-pick" hidden></label>
        <div class="row" style="align-items:center"><span class="muted" id="d-count">${(e.body || '').length}자</span><span class="muted" id="d-saved" aria-live="polite"></span></div>
      </form>
      <section class="section">
        <h2>지난 기록</h2>
        ${past.length ? past.map((k) => { const p = db.diary[k]; const dd = parse(k); return `<button class="past" data-act="diary-open" data-date="${k}"><div class="d"><b>${dd.getDate()}</b><span>${dd.getMonth() + 1}월 ${WD[dd.getDay()]}</span></div><div class="c"><b>${esc(p.title || (p.body || '').split('\n')[0].slice(0, 30) || '기분만 남긴 날')}</b><span>${esc((p.title ? p.body || '' : (p.body || '').split('\n').slice(1).join(' ')).slice(0, 60))}</span></div>${p.ph ? '<span class="muted" style="font-size:12px">사진 ' + p.ph + '</span>' : ''}<span class="dot" style="width:10px;height:10px;border-radius:5px;background:${moodColor(p.mood)}"></span></button>`; }).join('') : '<p class="empty">아직 지난 기록이 없어요.</p>'}
      </section>`;
  }

  // ---------- 로그인 · 설정 ----------
  const cloud = () => window.luneCloud || { state: 'loading' };
  function viewLogin() {
    const c = cloud();
    return `
      <header class="head"><div><p>하루결 계정으로 로그인해요</p><h1>lune</h1></div></header>
      <form class="card section" id="login-form">
        <label class="field"><span>이메일</span><input type="email" name="email" autocomplete="username" required></label>
        <label class="field"><span>비밀번호</span><input type="password" name="password" autocomplete="current-password" required></label>
        ${c.error ? `<p class="muted" style="margin:0;color:var(--sun)">${esc(c.error)}</p>` : ''}
        <button class="btn primary" type="submit">로그인</button>
      </form>
      <p class="muted" style="margin:0;text-align:center">로그인하면 폰·아이패드 어디서든 같은 기록을 볼 수 있어요.</p>
      <button class="link-btn" data-act="skip-login" style="align-self:center">로그인 없이 이 기기에서만 쓰기</button>`;
  }
  function viewSettings() {
    const c = cloud();
    const acct = c.state === 'signedIn' ? `
        <div class="row"><h2>계정</h2><span class="muted">${esc(c.sync || '')}</span></div>
        <p class="muted" style="margin:0">${esc(c.email)}</p>
        <button class="btn primary" data-act="import-haru">하루결 기록 가져오기</button>
        <button class="btn ghost" data-act="import-photos">하루결 일기 사진 가져오기</button>
        <input type="file" accept="application/json,.json" id="haru-photo-file" hidden>
        <button class="btn ghost" data-act="logout">로그아웃</button>` : `
        <div class="row"><h2>계정</h2></div>
        <p class="muted" style="margin:0">로그인하지 않아서 이 기기에만 저장돼요.</p>
        <button class="btn primary" data-act="go-login">로그인</button>`;
    return `
      <header class="head"><div><p>계정 · 기록 관리</p><h1>설정</h1></div></header>
      <div class="card settings">${acct}</div>
      <div class="card settings">
        <div class="row"><h2>일정 카테고리</h2><span class="muted">일정·루틴</span></div>
        <div class="bag">${cats().map((c, i) => `<button class="pill c-k${i}" data-act="cat-edit" data-kind="k" data-i="${i}"><span class="dot"></span>${esc(c.name)}</button>`).join('')}<button class="bag-item bag-add" data-act="cat-new" data-kind="k">+ 카테고리</button></div>
      </div>
      <div class="card settings">
        <div class="row"><h2>할 일 카테고리</h2><span class="muted">투두</span></div>
        <div class="bag">${tcats().map((c, i) => `<button class="pill c-t${i}" data-act="cat-edit" data-kind="t" data-i="${i}"><span class="dot"></span>${esc(c.name)}</button>`).join('')}<button class="bag-item bag-add" data-act="cat-new" data-kind="t">+ 카테고리</button></div>
      </div>
      <div class="card settings">
        <div class="row"><h2>백업</h2></div>
        <button class="btn ghost" data-act="export">백업 파일 저장</button>
        <label class="btn ghost" style="display:flex;align-items:center;justify-content:center">백업 파일 불러오기<input type="file" accept="application/json" id="import" hidden></label>
      </div>
      <a class="link-btn" href="#today" style="align-self:center">오늘로 돌아가기</a>`;
  }

  // ---------- 그리기 ----------
  const VIEWS = { today: viewToday, calendar: viewCalendar, todo: viewTodo, routine: viewRoutine, diary: viewDiary, settings: viewSettings, login: viewLogin };
  // 느좋체는 : · – ~ / 가 숫자보다 낮게 앉아서, 느좋체로 쓴 곳에서만 글자 높이 가운데로 살짝 올려요 (페이퍼로지는 원래 가운데예요)
  const PUNCT = { ':': '-0.1em', '·': '-0.045em', '–': '-0.05em', '-': '-0.05em', '~': '-0.07em', '/': '-0.035em' };
  function liftPunct(root) {
    if (!root || !document.createTreeWalker) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (/[:·–~\/-]/.test(n.nodeValue) && n.parentElement && !n.parentElement.closest('input, textarea, select, option, script, style, svg, .pc') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    for (const n of list) {
      const frag = document.createDocumentFragment();
      n.nodeValue.split(/([:·–~\/-])/).forEach((part) => {
        if (!part) return;
        if (PUNCT[part]) { const sp = document.createElement('span'); sp.className = 'pc'; sp.style.setProperty('--lift', PUNCT[part]); sp.textContent = part; frag.appendChild(sp); } else frag.appendChild(document.createTextNode(part));
      });
      n.replaceWith(frag);
    }
  }
  function render() {
    let t = VIEWS[tab()] ? tab() : 'today';
    if (cloud().state === 'signedOut' && !localStorage.getItem('lune:local') && t !== 'login') t = 'login';
    if (t === 'login' && cloud().state === 'signedIn') t = 'today';
    paintCats();
    app.innerHTML = VIEWS[t]();
    document.querySelectorAll('.tabbar a').forEach((a) => { if (a.dataset.tab === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    fab.hidden = !['today', 'calendar', 'todo', 'routine'].includes(t);
    fab.setAttribute('aria-label', { today: '일정 추가', calendar: '일정 추가', todo: '할 일 추가', routine: '루틴 추가' }[t] || '추가하기');
    document.querySelector('.tabbar').hidden = t === 'login';
    if (t === 'diary') { paintPhotos(); growDiary(app.querySelector('#diary-form textarea')); }
    liftPunct(app);
    document.title = { today: '오늘', calendar: '캘린더', todo: '할 일', routine: '루틴', diary: '일기', settings: '설정', login: '로그인' }[t] + ' · lune';
  }
  window.addEventListener('hashchange', () => { saveDiary(); render(); window.scrollTo(0, 0); });

  // ---------- 입력 시트 ----------
  const sheet = document.getElementById('sheet');
  const sheetForm = document.getElementById('sheet-form');
  const sheetBody = document.getElementById('sheet-body');
  const sheetDel = document.getElementById('sheet-delete');
  let onSave = null, onDelete = null;
  const catOptions = (sel, kind = 'k') => `<div class="opt-grid" role="radiogroup" aria-label="카테고리">${catList(kind).map((c, i) => `<label class="c-${kind}${i}"><input type="radio" name="cat" value="${c.name}" ${c.name === sel ? 'checked' : ''}><span><span class="dot"></span>${c.name}</span></label>`).join('')}</div>`;
  function openSheet(title, html, save, del) {
    document.getElementById('sheet-title').textContent = title;
    sheetBody.innerHTML = html;
    liftPunct(sheetBody);
    onSave = save; onDelete = del || null;
    sheetDel.hidden = !del;
    sheet.showModal();
    const first = sheetBody.querySelector('input[type=text], input:not([type])');
    if (first) setTimeout(() => first.focus(), 50);
  }
  sheetForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(sheetForm));
    if (onSave && onSave(f) !== false) { save(); sheet.close(); render(); }
  });
  sheet.addEventListener('click', (ev) => { if (ev.target === sheet || ev.target.closest('[data-close]')) sheet.close(); });
  sheetDel.addEventListener('click', () => { if (onDelete && confirm('삭제할까요?')) { onDelete(); save(); sheet.close(); render(); } });

  function eventSheet(e, date) {
    const isNew = !e; e = e || { date: date || today(), start: '', end: '', title: '', cat: '기본', place: '' };
    openSheet(isNew ? '일정 추가' : '일정 고치기', `
      <label class="field"><span>제목</span><input name="title" value="${esc(e.title)}" required autocomplete="off"></label>
      <div class="field-row"><label class="field"><span>시작 날짜</span><input type="date" name="date" value="${e.date}" required></label><label class="field"><span>끝 날짜</span><input type="date" name="endDate" value="${esc(isMulti(e) ? e.endDate : '')}"></label></div>
      <div class="field-row"><label class="field"><span>시작</span><input type="time" name="start" value="${esc(e.start)}"></label><label class="field"><span>끝</span><input type="time" name="end" value="${esc(e.end)}"></label></div>
      <label class="field"><span>장소</span><input name="place" value="${esc(e.place)}" autocomplete="off"></label>
      <div class="field"><span>카테고리</span>${catOptions(e.cat)}</div>`,
      (f) => {
        if (!f.title.trim()) return false;
        const v = { title: f.title.trim(), date: f.date, endDate: f.endDate && f.endDate > f.date ? f.endDate : '', start: f.start, end: f.end, place: f.place.trim(), cat: f.cat || '기본' };
        if (f.endDate && f.endDate < f.date) { alert('끝 날짜가 시작 날짜보다 빨라요.'); return false; }
        if (isNew) db.events.push(Object.assign({ id: uid() }, v)); else Object.assign(e, v);
        ui.picked = v.date; ui.calDay = v.date; ui.calMonth = v.date.slice(0, 7);
      },
      isNew ? null : () => { tomb(e.id); db.events = db.events.filter((x) => x.id !== e.id); });
  }
  function todoSheet(x, quad) {
    const isNew = !x; x = x || { title: '', cat: tcats()[0].name, quad: quad || 0, slot: '오전', date: ui.todoDay, due: '' };
    openSheet(isNew ? '할 일 추가' : '할 일 고치기', `
      <label class="field"><span>할 일</span><input name="title" value="${esc(x.title)}" required autocomplete="off"></label>
      <div class="field-row"><label class="field"><span>할 날</span><input type="date" name="date" value="${esc(x.date || '')}"></label><label class="field"><span>마감</span><input type="date" name="due" value="${esc(x.due || '')}"></label></div>
      <div class="field"><span>어디에 둘까요?</span><div class="opt-grid">${QUADS.map((q, i) => `<label><input type="radio" name="quad" value="${i}" ${i === (x.quad || 0) ? 'checked' : ''}><span>${q.title}</span></label>`).join('')}</div></div>
      <div class="field"><span>언제 할까요?</span><div class="opt-grid">${SLOTS.map((s) => `<label><input type="radio" name="slot" value="${s.name}" ${s.name === slotOf(x) ? 'checked' : ''}><span>${s.name}</span></label>`).join('')}</div></div>
      <div class="field"><span>카테고리</span>${catOptions(x.cat, 't')}</div>`,
      (f) => {
        if (!f.title.trim()) return false;
        const v = { title: f.title.trim(), date: f.date || '', due: f.due || '', quad: Number(f.quad || 0), slot: f.slot || '오전', cat: f.cat || tcats()[0].name };
        if (isNew) db.todos.push(Object.assign({ id: uid(), done: false }, v)); else Object.assign(x, v);
        if (v.date) ui.todoDay = v.date;
      },
      isNew ? null : () => { tomb(x.id); db.todos = db.todos.filter((t) => t.id !== x.id); });
  }
  function routineSheet(r) {
    const isNew = !r; r = r || { name: '', when: '', cat: '기본', start: today() };
    const f = freqOf(r);
    const types = [['daily', '매일'], ['days', '요일 고르기'], ['interval', '며칠마다'], ['week', '일주일에 몇 번'], ['month', '한 달에 몇 번']];
    openSheet(isNew ? '루틴 추가' : '루틴 고치기', `
      <label class="field"><span>이름</span><input name="name" value="${esc(r.name)}" required autocomplete="off"></label>
      <div class="field"><span>얼마나 자주</span><div class="opt-grid" id="freq-types">${types.map(([v, l]) => `<label><input type="radio" name="ftype" value="${v}" ${f.type === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
      <div class="field" data-freq="days"><span>요일</span><div class="opt-grid">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" name="fday" value="${d}" ${f.days.includes(d) ? 'checked' : ''}><span>${WD[d]}</span></label>`).join('')}</div></div>
      <label class="field" data-freq="interval week month"><span id="fn-label">횟수</span><input type="number" name="fn" min="1" max="31" value="${f.n}" inputmode="numeric"></label>
      <label class="field"><span>시작하는 날</span><input type="date" name="start" value="${esc(r.start || today())}"></label>
      <label class="field"><span>메모 (예: 아침, 자기 전)</span><input name="when" value="${esc(r.when)}" autocomplete="off"></label>
      <div class="field"><span>카테고리</span>${catOptions(r.cat)}</div>`,
      (form) => {
        if (!form.name.trim()) return false;
        const days = [...sheetForm.querySelectorAll('input[name=fday]:checked')].map((x) => Number(x.value));
        const type = form.ftype || 'daily';
        if (type === 'days' && !days.length) { alert('요일을 하나 이상 골라 주세요.'); return false; }
        const v = { name: form.name.trim(), when: form.when.trim(), cat: form.cat || '기본', start: form.start || today(), freq: { type, days, n: Math.max(1, Math.min(31, Number(form.fn) || 1)) } };
        if (isNew) db.routines.push(Object.assign({ id: uid() }, v)); else Object.assign(r, v);
      },
      isNew ? null : () => { tomb(r.id); db.routines = db.routines.filter((x) => x.id !== r.id); });
    const sync = () => {
      const type = (sheetForm.querySelector('input[name=ftype]:checked') || {}).value || 'daily';
      sheetForm.querySelectorAll('[data-freq]').forEach((el) => { el.hidden = !el.dataset.freq.split(' ').includes(type); });
      const lab = document.getElementById('fn-label');
      if (lab) lab.textContent = { interval: '며칠마다 할까요?', week: '일주일에 몇 번?', month: '한 달에 몇 번?' }[type] || '횟수';
    };
    sheetForm.querySelectorAll('input[name=ftype]').forEach((el) => el.addEventListener('change', sync));
    sync();
  }
  function bagSheet(b) {
    const isNew = !b; b = b || { name: '' };
    openSheet(isNew ? '챙길 것 추가' : '챙길 것 고치기', `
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
    openSheet(isNew ? (isT ? '할 일 카테고리 추가' : '일정 카테고리 추가') : '카테고리 고치기', `
      <label class="field"><span>이름</span><input name="name" value="${esc(c.name)}" required autocomplete="off"></label>
      <label class="field"><span>색</span><input type="color" name="color" value="${okColor(c.color)}" style="padding:4px;height:46px"></label>`,
      (f) => {
        const name = f.name.trim(); if (!name) return false;
        if (!db[field] || !db[field].length) db[field] = (isT ? DEFAULT_TCATS : DEFAULT_CATS).map((x) => Object.assign({}, x));
        const list = db[field];
        if (list.some((x, j) => x.name === name && j !== i)) { alert('같은 이름의 카테고리가 이미 있어요.'); return false; }
        db.catRev = Date.now();
        if (isNew) { list.push({ name, color: okColor(f.color) }); return; }
        const old = list[i].name;
        list[i] = { name, color: okColor(f.color) };
        if (old !== name) for (const arr of arrs()) arr.forEach((x) => { if (x.cat === old) x.cat = name; });
      },
      isNew || catList(kind).length <= 1 ? null : () => {
        db.catRev = Date.now();
        const list = db[field]; const old = list[i].name; list.splice(i, 1);
        const to = list[0].name;
        for (const arr of arrs()) arr.forEach((x) => { if (x.cat === old) x.cat = to; });
      });
  }
  function bagManage() {
    openSheet('가방 속 목록', `<p class="muted" style="margin:0">고칠 항목을 눌러 주세요.</p><div class="bag">${dayBag(ui.picked).map((b) => `<button type="button" class="bag-item" data-act="bag-edit" data-id="${b.id}">${esc(b.name)}</button>`).join('')}</div>`, () => {});
  }

  // ---------- 누르기 ----------
  document.addEventListener('click', (ev) => {
    const jump = ev.target.closest('input[data-jump]');
    if (jump) { try { if (jump.showPicker) jump.showPicker(); } catch (e) { /* 휴대폰은 바로 열려요 */ } return; }
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act, id = el.dataset.id;
    const find = (arr) => arr.find((x) => x.id === id);
    switch (a) {
      case 'pick': ui.picked = el.dataset.date; if (el.classList.contains('back-today')) ui.weekOf = ui.picked; break;
      case 'week': ui.weekOf = addDays(weekStart(ui.weekOf || ui.picked), 7 * Number(el.dataset.step)); break;
      case 'bag': { const m = db.bagDone[ui.picked] = db.bagDone[ui.picked] || {}; m[id] = !m[id]; save(); break; }
      case 'bag-new': bagSheet(); return;
      case 'bag-manage': bagManage(); return;
      case 'bag-edit': sheet.close(); bagSheet(find(dayBag(ui.picked))); return;
      case 'event-edit': eventSheet(find(db.events)); return;
      case 'month': { const [y, m] = ui.calMonth.split('-').map(Number); const d = new Date(y, m - 1 + Number(el.dataset.step), 1); ui.calMonth = d.getFullYear() + '-' + pad(d.getMonth() + 1); break; }
      case 'cal-day': ui.calDay = el.dataset.date; break;
      case 'cal-cat': { const n = el.dataset.cat; if (n === '전체') ui.calSel = []; else { ui.calSel = ui.calSel.includes(n) ? ui.calSel.filter((x) => x !== n) : ui.calSel.concat(n); if (ui.calSel.length === cats().length) ui.calSel = []; } break; }
      case 'todo-view': ui.todoView = el.dataset.view; break;
      case 'todo-day': { const st = Number(el.dataset.step); ui.todoDay = st === 0 ? today() : addDays(ui.todoDay, st); break; }
      case 'todo-toggle': { const x = find(db.todos); x.done = !x.done; save(); break; }
      case 'todo-edit': todoSheet(find(db.todos)); return;
      case 'todo-new': todoSheet(null, Number(el.dataset.quad)); return;
      case 'todo-clear': if (!confirm('끝낸 일을 모두 지울까요?')) return; db.todos.filter((x) => x.done).forEach((x) => tomb(x.id)); db.todos = db.todos.filter((x) => !x.done); save(); break;
      case 'routine-tick': { const t = today(); const m = db.routineLog[t] = db.routineLog[t] || {}; m[id] = !m[id]; save(); break; }
      case 'routine-edit': routineSheet(find(db.routines)); return;
      case 'mood': { const d = ui.diaryDay; db.diary[d] = Object.assign(db.diary[d] || {}, readDiary(), { mood: el.dataset.mood }); save(); break; }
      case 'diary-open': saveDiary(); ui.diaryDay = el.dataset.date; window.scrollTo(0, 0); break;
      case 'diary-today': saveDiary(); ui.diaryDay = today(); break;
      case 'export': exportData(); return;
      case 'photo-del': { const d = ui.diaryDay; if (!confirm('이 사진을 뺄까요?')) return; phGet(d).then((list) => { list.splice(Number(el.dataset.i), 1); return phPut(d, list); }).then(() => render()); return; }
      case 'photo-big': el.classList.toggle('big'); return;
      case 'import-photos': importHaruPhotos(true).then((n) => { alert(n.days ? '하루결 일기 사진 ' + n.photos + '장(' + n.days + '일치)을 가져왔어요.\n사진은 이 기기에만 저장돼요.' : '이 기기에서 하루결 사진을 찾지 못했어요.\n하루결 설정에서 내보낸 백업 파일(JSON)을 골라 주세요.'); if (!n.days) document.getElementById('haru-photo-file').click(); render(); }).catch((e) => alert(e.message || '사진을 가져오지 못했어요.')); return;
      case 'cat-edit': catSheet(Number(el.dataset.i), el.dataset.kind); return;
      case 'cat-new': catSheet(null, el.dataset.kind); return;
      case 'skip-login': localStorage.setItem('lune:local', '1'); location.hash = '#today'; break;
      case 'go-login': localStorage.removeItem('lune:local'); location.hash = '#login'; break;
      case 'logout': if (!confirm('로그아웃할까요? 이 기기의 기록은 남아요.')) return; localStorage.removeItem('lune:local'); cloud().signOut(); return;
      case 'import-haru': {
        el.disabled = true; el.textContent = '가져오는 중…';
        cloud().importHaru().then((n) => importHaruPhotos().catch(() => ({ photos: 0, days: 0 })).then((ph) => { n.ph = ph; return n; })).then((n) => { alert('하루결에서 가져왔어요.\n\n일정 카테고리 ' + n.cats + '개, 할 일 카테고리 ' + n.tcats + '개\n일정: 하루결 ' + n.src.events + '개 → lune ' + n.totalEvents + '개 (반복 일정은 날짜마다 하나씩)\n할 일: 하루결 ' + n.src.todos + '개' + (n.src.repeatTodos ? ' + 반복 ' + n.src.repeatTodos + '개' : '') + ' → lune ' + n.totalTodos + '개 (반복 할 일은 2주 전~두 달 뒤 날짜마다)\n루틴: ' + n.src.routines + '개\n일기: ' + n.diary + '개' + (n.ph && n.ph.photos ? '\n일기 사진: ' + n.ph.photos + '장 (이 기기에만 저장)' : '') + (n.replacedTodos ? '\n\n전에 가져온 일정 ' + n.replacedEvents + '개, 할 일 ' + n.replacedTodos + '개는 새 내용으로 바꿨어요.' : '')); render(); })
          .catch((e) => { alert(e.message || '가져오지 못했어요.'); render(); });
        return;
      }
      default: return;
    }
    render();
  });
  fab.addEventListener('click', () => {
    const t = tab();
    if (t === 'todo') todoSheet(); else if (t === 'routine') routineSheet(); else eventSheet(null, t === 'calendar' ? ui.calDay : ui.picked);
  });

  // 일기 저장
  function readDiary() { const f = document.getElementById('diary-form'); return f ? { body: f.body.value } : {}; }
  document.addEventListener('submit', (ev) => {
    if (ev.target.id === 'login-form') {
      ev.preventDefault();
      const f = ev.target; const b = f.querySelector('button[type=submit]'); b.disabled = true; b.textContent = '로그인 중…';
      cloud().signIn(f.email.value.trim(), f.password.value).then((ok) => { if (ok) location.hash = '#today'; else render(); });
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
    return new Promise((res, rej) => { const r = indexedDB.open('lune-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('days', { keyPath: 'date' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(new Error('이 기기에서 사진 저장소를 열 수 없어요.')); });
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
      box.innerHTML = list.map((src, i) => `<div class="photo"><button type="button" class="photo-img" data-act="photo-big" aria-label="사진 크게 보기"><img src="${src}" alt=""></button><button type="button" class="photo-x" data-act="photo-del" data-i="${i}" aria-label="사진 빼기">×</button></div>`).join('');
    }).catch(() => {});
  }
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => { try { const k = Math.min(1, 1600 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.85)); } catch (e) { rej(e); } finally { URL.revokeObjectURL(url); } };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('읽을 수 없는 사진이에요.')); };
      img.src = url;
    });
  }
  async function addPhotos(date, files) {
    const add = []; let bad = 0;
    for (const f of files) { try { add.push(await shrink(f)); } catch (e) { bad++; } }
    if (add.length) await phPut(date, (await phGet(date)).concat(add));
    if (bad) alert('사진 ' + bad + '장은 열 수 없어서 빼고 넣었어요.');
    render();
  }
  const isImg = (v) => typeof v === 'string' && v.startsWith('data:image/') && !v.startsWith('data:image/svg');
  function journalPhotos(journals, resolve) {
    // 하루결 일기 사진과 식사 사진을 날짜별로 모아요 (대표 사진을 맨 앞에)
    const out = {};
    for (const [d, j] of Object.entries(journals || {})) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !j) continue;
      let list = Array.isArray(j.photos) ? j.photos.slice() : [];
      const ci = Number.isInteger(j.coverPhotoIndex) ? j.coverPhotoIndex : 0;
      if (ci > 0 && ci < list.length) list = [list[ci]].concat(list.filter((_, i) => i !== ci));
      for (const m of Object.values(j.meals || {})) if (m && Array.isArray(m.photos)) list = list.concat(m.photos);
      if (list.length) out[d] = list;
    }
    return out;
  }
  async function savePhotoDays(days) {
    let n = 0, dn = 0;
    for (const [d, list] of Object.entries(days)) {
      const ok = list.filter(isImg); if (!ok.length) continue;
      const have = await phGet(d); const fresh = ok.filter((x) => !have.includes(x));
      if (!fresh.length) continue;
      await phPut(d, have.concat(fresh)); n += fresh.length; dn++;
    }
    return { photos: n, days: dn };
  }
  async function haruPhotoStore() {
    // 하루결이 같은 기기에 따로 넣어 둔 사진 원본 (있을 때만 읽어요, 새로 만들지 않아요)
    if (indexedDB.databases) { const all = await indexedDB.databases(); if (!all.some((x) => x.name === 'harugyeol-photos')) return null; }
    return new Promise((res) => {
      const r = indexedDB.open('harugyeol-photos');
      r.onupgradeneeded = () => { r.transaction.abort(); };
      r.onsuccess = () => { const x = r.result; if (!x.objectStoreNames.contains('photos')) { x.close(); res(null); } else res(x); };
      r.onerror = () => res(null);
    });
  }
  async function importHaruPhotos() {
    let st = null; try { st = JSON.parse(localStorage.getItem('harugyeol-v1') || 'null'); } catch (e) { st = null; }
    if (!st || !st.journals) return { photos: 0, days: 0 };
    const days = journalPhotos(st.journals);
    const refs = Object.values(days).flat().filter((v) => typeof v === 'string' && v.includes('#harugyeol-photo-'));
    if (refs.length) {
      const x = await haruPhotoStore();
      if (x) {
        const owner = localStorage.getItem('harugyeol-cloud-owner');
        const get = (id) => new Promise((res) => { const q = x.transaction('photos').objectStore('photos').get(id); q.onsuccess = () => res(q.result); q.onerror = () => res(null); });
        for (const [d, list] of Object.entries(days)) {
          const outList = [];
          for (const v of list) {
            const m = typeof v === 'string' && v.match(/#harugyeol-photo-([0-9a-f]{64})$/);
            if (!m) { outList.push(v); continue; }
            const row = await get(m[1]);
            if (row && row.owner === owner && isImg(row.data)) outList.push(row.data);
          }
          days[d] = outList;
        }
        x.close();
      }
    }
    return savePhotoDays(days);
  }
  function photosFromBackup(data) {
    const find = (o, depth) => { if (!o || typeof o !== 'object' || depth > 3) return null; if (o.journals && typeof o.journals === 'object') return o.journals; for (const v of Object.values(o)) { const r = find(v, depth + 1); if (r) return r; } return null; };
    return savePhotoDays(journalPhotos(find(data, 0)));
  }

  // 백업
  function exportData() {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lune-백업-' + today() + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  document.addEventListener('change', (ev) => {
    const j = ev.target.dataset && ev.target.dataset.jump;
    if (j && /^\d{4}-\d{2}-\d{2}$/.test(ev.target.value)) { if (j === 'diaryDay') saveDiary(); ui[j] = ev.target.value; if (j === 'picked') ui.weekOf = ev.target.value; render(); return; }
    if (ev.target.id === 'photo-pick' && ev.target.files.length) { addPhotos(ui.diaryDay, [...ev.target.files]); return; }
    if (ev.target.id === 'haru-photo-file' && ev.target.files[0]) {
      ev.target.files[0].text().then((txt) => photosFromBackup(JSON.parse(txt))).then((n) => { alert(n.days ? '백업 파일에서 사진 ' + n.photos + '장(' + n.days + '일치)을 가져왔어요.\n사진은 이 기기에만 저장돼요.' : '이 파일에는 일기 사진이 없어요.'); render(); }).catch(() => alert('이 파일은 읽을 수 없어요.'));
      return;
    }
    if (ev.target.id !== 'import' || !ev.target.files[0]) return;
    ev.target.files[0].text().then((txt) => {
      const d = JSON.parse(txt);
      if (!d || !Array.isArray(d.events)) throw new Error('bad');
      if (!confirm('지금 기록을 백업 파일 내용으로 바꿀까요?')) return;
      db = Object.assign(blank(), d); if (!(Array.isArray(d.todoCats) && d.todoCats.length)) { delete db.todoCats; splitCats(db); } migrateBag(db); save(); location.hash = '#today'; render();
    }).catch(() => alert('이 파일은 불러올 수 없어요.'));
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
      (remote[key] || []).forEach((x) => map.set(x.id, x));
      (local[key] || []).forEach((x) => map.set(x.id, x));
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
    out.diary = Object.assign({}, remote.diary || {}, local.diary || {});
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
  const HARU_MOOD = { 행복함: '최고', 즐거움: '최고', 설렘: '최고', 뿌듯함: '최고', 평온함: '좋음', 피곤함: '지침', 졸림: '지침', 우울함: '우울', 슬픔: '우울', 불안함: '우울', 스트레스: '우울', 화남: '우울' };
  function haruRepeats(o, date) {
    const rule = ['daily', 'weekly', 'weekdays', 'monthly', 'yearly', 'custom'].includes(o.repeat) ? o.repeat : '';
    if (!rule || !o.date || date < o.date || (o.repeatUntil && date > o.repeatUntil)) return false;
    const n = diffDays(o.date, date), wd = parse(date).getDay();
    const days = Array.isArray(o.repeatDays) && o.repeatDays.length ? o.repeatDays : [parse(o.date).getDay()];
    if (rule === 'daily') return true;
    if (rule === 'weekly') return n % 7 === 0;
    if (rule === 'weekdays') return days.includes(wd);
    if (rule === 'monthly') return date.slice(8) === o.date.slice(8);
    if (rule === 'yearly') return date.slice(5) === o.date.slice(5);
    const iv = Math.max(1, Math.floor(Number(o.repeatInterval) || 1));
    const months = (Number(date.slice(0, 4)) - Number(o.date.slice(0, 4))) * 12 + Number(date.slice(5, 7)) - Number(o.date.slice(5, 7));
    if (o.repeatUnit === 'week') return days.includes(wd) && Math.floor(diffDays(weekStart(o.date), weekStart(date)) / 7) % iv === 0;
    if (o.repeatUnit === 'month') return months % iv === 0 && date.slice(8) === o.date.slice(8);
    if (o.repeatUnit === 'year') return (Number(date.slice(0, 4)) - Number(o.date.slice(0, 4))) % iv === 0 && date.slice(5) === o.date.slice(5);
    return n % iv === 0;
  }
  function importHaru(s) {
    // 카테고리부터 이름·색 그대로 옮겨요
    // 일정 카테고리와 할 일 카테고리는 하루결처럼 따로 옮겨요
    const isHex = (c) => /^#[0-9a-fA-F]{6}$/.test(c || '');
    const mk = (list) => {
      const m = new Map(list.map((c) => [c.name, Object.assign({}, c)]));
      return { m, add: (name, color) => { name = String(name || '').trim(); if (!name) return ''; if (!m.has(name)) m.set(name, { name, color: okColor(color) }); else if (isHex(color)) m.get(name).color = color; return name; } };
    };
    const E = mk(cats()), T = mk(Array.isArray(db.todoCats) && db.todoCats.length ? db.todoCats : []);
    const evCats = Array.isArray(s.eventCategories) ? s.eventCategories : [];
    evCats.forEach((c) => c && E.add(c.name, c.color));
    const PAL = ['#527d91', '#9775a1', '#a57b38', '#578371', '#aa6b73'];
    const sc = s.sectionColors && typeof s.sectionColors === 'object' ? s.sectionColors : {};
    const secs = (Array.isArray(s.sections) ? s.sections : []).map((n) => (typeof n === 'string' ? n : n && n.name)).filter(Boolean);
    const todoDefault = String(s.todoDefaultSectionName || '').trim() || '기본';
    const secColor = (name) => (isHex(sc[name]) ? sc[name] : name === todoDefault && isHex(s.todoDefaultSectionColor) ? s.todoDefaultSectionColor : PAL[Math.max(0, secs.indexOf(name)) % 5]);
    secs.forEach((n) => T.add(n, secColor(n)));
    const evDefault = (evCats.find((c) => c && (c.name === '카테고리 미정' || c.name === '기본')) || evCats[0] || { name: '기본' }).name;
    const catName = (n, fallback) => E.add(String(n || '').trim() || fallback || '기본') || '기본';
    const tcatName = (n) => { const name = String(n || '').trim() || todoDefault; return T.add(name, secColor(name)); };
    const ev = [], todos = [], routines = [], log = {}, diary = {};
    const src = { events: 0, todos: 0, routines: 0 };
    const until = addDays(today(), 365);
    const evs = Array.isArray(s.events) ? s.events : [];
    const overrides = new Set(evs.filter((e) => e.repeatParent && e.repeatDate).map((e) => e.repeatParent + '|' + e.repeatDate));
    for (const e of evs) {
      if (!e || !e.date || !e.title || e.deleted) continue;
      if (!e.repeatParent) src.events++;
      const base = { title: String(e.title), start: e.allDay ? '' : (e.start || ''), end: e.allDay ? '' : (e.end || ''), place: e.location || '', cat: catName(e.category, evDefault), from: 'haru' };
      if (['daily', 'weekly', 'weekdays', 'monthly', 'yearly', 'custom'].includes(e.repeat) && !e.repeatParent) {
        const skip = new Set(Array.isArray(e.repeatSkip) ? e.repeatSkip : []);
        const stop = e.repeatUntil && e.repeatUntil < until ? e.repeatUntil : until;
        for (let d = e.date, i = 0; d <= stop && i < 800; d = addDays(d, 1), i++) {
          if (haruRepeats(e, d) && !skip.has(d) && !overrides.has(e.id + '|' + d)) ev.push(Object.assign({ id: 'h-' + e.id + '-' + d, date: d }, base));
        }
      } else ev.push(Object.assign({ id: 'h-' + e.id, date: e.date, endDate: e.endDate && e.endDate > e.date ? e.endDate : '' }, base));
    }
    const tlist = Array.isArray(s.todos) ? s.todos : [];
    const tids = new Set(tlist.map((t) => t && t.id));
    const tomorrow = addDays(today(), 1);
    const pushTodo = (t, date, due, id) => {
      const h = Number(String(t.time || '').slice(0, 2));
      const slot = t.time ? (h < 12 ? '오전' : h < 14 ? '점심' : h < 18 ? '오후' : '밤') : '오전';
      const key = due || date;
      const urgent = !!key && key <= tomorrow;
      const quad = t.important ? (urgent ? 0 : 1) : (urgent ? 2 : 3);
      todos.push({ id: 'h-' + id, title: String(t.title), date: date || '', due: due || '', time: t.time || '', done: t.status === 'done' || t.status === 'cancelled', quad, slot, cat: tcatName(t.section), from: 'haru', rep: String(id).includes('::') });
    };
    for (const t of tlist) {
      if (!t || !t.title || t.status === 'moved' || t.repeatSkip) continue;
      const isMaster = ['daily', 'weekly', 'weekdays', 'monthly', 'yearly', 'custom'].includes(t.repeat) && !t.repeatParent;
      if (!isMaster) { src.todos++; pushTodo(t, t.date, t.due, t.id); continue; }
      // 반복 할 일은 2주 전부터 두 달 뒤까지 날짜마다 하나씩 만들어요
      src.repeatTodos = (src.repeatTodos || 0) + 1;
      const skip = new Set(Array.isArray(t.repeatSkip) ? t.repeatSkip : []);
      let from = addDays(today(), -14); if (t.date > from) from = t.date;
      const stop = t.repeatUntil && t.repeatUntil < addDays(today(), 60) ? t.repeatUntil : addDays(today(), 60);
      for (let d = from, i = 0; d <= stop && i < 400; d = addDays(d, 1), i++) {
        if (!haruRepeats(t, d) || skip.has(d) || tids.has(t.id + '::' + d)) continue;
        const shift = diffDays(t.date, d);
        pushTodo(Object.assign({}, t, { status: d === t.date ? t.status : 'open' }), d, t.due ? addDays(t.due, shift) : '', t.id + '::' + d);
      }
    }
    const logs = s.routineLogs || {};
    for (const r of Array.isArray(s.routines) ? s.routines : []) {
      if (!r || !r.title) continue;
      src.routines++;
      const id = 'h-' + r.id;
      const days = Array.isArray(r.days) ? r.days.map(Number) : [];
      routines.push({ id, name: String(r.title), when: r.note ? String(r.note).slice(0, 30) : '', cat: '기본', start: r.startDate || '', freq: days.length && days.length < 7 ? { type: 'days', days, n: 2 } : { type: 'daily', days: [], n: 2 }, from: 'haru' });
      for (const [k, v] of Object.entries(logs)) {
        if (k.startsWith(r.id + '_') && v && v.done === true) { const d = k.slice(r.id.length + 1); (log[d] = log[d] || {})[id] = true; }
      }
      (r.logs || []).forEach((d) => { (log[d] = log[d] || {})[id] = true; });
    }
    for (const [d, j] of Object.entries(s.journals || {})) {
      if (!j || !/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
      const body = typeof j.text === 'string' ? j.text : '';
      const title = typeof j.headline === 'string' ? j.headline : '';
      if (!body && !title && !j.overallMood) continue;
      if (db.diary[d] && (db.diary[d].body || db.diary[d].title)) continue; // lune에 이미 쓴 일기는 그대로 둬요
      diary[d] = { title, body, mood: HARU_MOOD[j.overallMood] || '' };
    }
    db.categories = [...E.m.values()];
    // 하루결 할 일 카테고리 순서대로, 쓰이는 것만
    const usedT = new Set(todos.map((x) => x.cat).concat(db.todos.filter((x) => x.from !== 'haru').map((x) => x.cat)));
    const order = [...new Set(secs.concat([...T.m.keys()]))];
    db.todoCats = order.filter((n) => T.m.has(n) && (usedT.has(n) || secs.includes(n))).map((n) => T.m.get(n));
    if (!db.todoCats.length) db.todoCats = DEFAULT_TCATS.map((c) => Object.assign({}, c));
    // 할 일에만 쓰이던 이름이 일정 카테고리에 남아 있으면 지워요
    const evUsed = new Set(ev.map((x) => x.cat).concat(db.events.filter((x) => x.from !== 'haru').map((x) => x.cat), db.routines.map((x) => x.cat), evCats.map((c) => c && c.name)));
    db.categories = db.categories.filter((c) => evUsed.has(c.name) || DEFAULT_CATS.some((d) => d.name === c.name));
    db.catRev = Date.now(); db.catFix = 1;
    // 다시 가져오면 하루결에서 온 일정·할 일은 새 내용으로 바꿔요 (lune에서 끝낸 표시는 그대로)
    const replaceHaru = (arr, add) => {
      const old = new Map(arr.filter((x) => x.from === 'haru').map((x) => [x.id, x]));
      const mine = arr.filter((x) => x.from !== 'haru');
      const fresh = add.filter((x) => !db.deleted[x.id]).map((x) => { const o = old.get(x.id); return o && o.done && 'done' in x ? Object.assign(x, { done: true }) : x; });
      return mine.concat(fresh);
    };
    const keep = (arr, add) => { const ids = new Set(arr.map((x) => x.id)); return arr.concat(add.filter((x) => !ids.has(x.id) && !db.deleted[x.id])); };
    const before = { e: db.events.filter((x) => x.from === 'haru').length, t: db.todos.filter((x) => x.from === 'haru').length, r: db.routines.length };
    db.events = replaceHaru(db.events, ev); db.todos = replaceHaru(db.todos, todos); db.routines = keep(db.routines, routines);
    for (const [d, v] of Object.entries(log)) db.routineLog[d] = Object.assign({}, v, db.routineLog[d] || {});
    Object.assign(db.diary, diary);
    save();
    return { replacedEvents: before.e, replacedTodos: before.t, events: ev.length, todos: todos.length, routines: db.routines.length - before.r, diary: Object.keys(diary).length, cats: db.categories.length, tcats: db.todoCats.length, src, expanded: ev.length, totalTodos: todos.length, totalEvents: ev.length };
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
    replace: (data, notify) => { db = Object.assign(blank(), data); migrateBag(db); if (!(Array.isArray(data.todoCats) && data.todoCats.length)) { delete db.todoCats; splitCats(db); } save(notify !== false && notify); const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest('#diary-form'); if (!sheet.open && !typing) render(); },
    merge: mergeData,
    importHaru
  };
  window.addEventListener('lune-cloud', () => { if (!sheet.open) render(); });

  render();
})();
