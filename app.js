(() => {
  'use strict';

  // ---------- 기본 데이터 ----------
  const CATS = [
    { name: '기본', key: 'basic' }, { name: '약속', key: 'meet' }, { name: '알바', key: 'job' },
    { name: '동아리', key: 'club' }, { name: 'OTK', key: 'otk' }, { name: '강의', key: 'lecture' }
  ];
  const catKey = (n) => (CATS.find((c) => c.name === n) || CATS[0]).key;
  const QUADS = [
    { title: 'DO', sub: '먼저 하기', cat: '강의' },
    { title: 'Decide', sub: '언제 할지 계획하기', cat: '알바' },
    { title: 'Delegate', sub: '위임하기', cat: 'OTK' },
    { title: 'Delete', sub: '제거하기', cat: '약속' }
  ];
  const SLOTS = [
    { name: '아침', range: '오전 6시 – 12시', icon: 'M4 18h16M7 18a5 5 0 0 1 10 0M12 7v3M5.6 10.6l1.8 1.8M18.4 10.6l-1.8 1.8' },
    { name: '점심', range: '오후 12시 – 6시', icon: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4' },
    { name: '저녁', range: '오후 6시 – 자정', icon: 'M19 14.5A7 7 0 1 1 9.5 5a5.5 5.5 0 0 0 9.5 9.5z' }
  ];
  const MOODS = [['최고', '#F2B880'], ['좋음', '#E9A3A0'], ['보통', '#C9C2B8'], ['지침', '#9DB7D5'], ['우울', '#A9A0C8']];
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const KEY = 'naeharu:v1';

  // ---------- 저장 ----------
  const blank = () => ({ events: [], todos: [], bag: [], bagDone: {}, routines: [], routineLog: {}, diary: {} });
  let db = load();
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); return d ? Object.assign(blank(), d) : blank(); }
    catch (e) { return blank(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { alert('저장 공간이 부족해서 저장하지 못했어요.'); } }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- 날짜 ----------
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => ymd(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const label = (s) => { const d = parse(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[d.getDay()] + '요일'; };
  const weekStart = (s) => { const d = parse(s); const off = (d.getDay() + 6) % 7; d.setDate(d.getDate() - off); return ymd(d); };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const PEN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';

  // ---------- 화면 상태 ----------
  const ui = { picked: today(), calMonth: today().slice(0, 7), calDay: today(), calCat: '전체', todoView: '매트릭스', diaryDay: today() };
  const app = document.getElementById('app');
  const fab = document.getElementById('fab');
  const tab = () => (location.hash.replace('#', '') || 'today');

  const eventsOn = (date) => db.events.filter((e) => e.date === date).sort((a, b) => (a.start || '').localeCompare(b.start || ''));

  // ---------- 오늘 ----------
  function viewToday() {
    const t = today();
    const ws = weekStart(t);
    const days = [...Array(7)].map((_, i) => addDays(ws, i));
    const sel = ui.picked;
    const evs = eventsOn(sel);
    const bagDone = db.bagDone[sel] || {};
    const packed = db.bag.filter((b) => bagDone[b.id]).length;
    const left = db.todos.filter((x) => !x.done).length;
    return `
      <header class="head">
        <div><p>${esc(label(t))}</p><h1>오늘 하루</h1></div>
        <div class="head-actions"><a class="icon-btn" href="#settings" aria-label="설정"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></a></div>
      </header>
      <div class="week">
        ${days.map((d) => {
          const has = eventsOn(d)[0];
          return `<button class="day" data-act="pick" data-date="${d}" aria-pressed="${d === sel}" aria-label="${esc(label(d))}">
            <small>${WD[parse(d).getDay()]}</small><b>${parse(d).getDate()}</b>
            <span class="dot ${has ? 'c-' + catKey(has.cat) : ''}" style="${has ? '' : 'background:transparent'}"></span></button>`;
        }).join('')}
      </div>
      <section class="card section">
        <div class="row"><h2>가방 속</h2><span class="muted">${packed} / ${db.bag.length} 챙김</span></div>
        <div class="bag">
          ${db.bag.map((b) => `<button class="bag-item c-${catKey(b.cat)}" data-act="bag" data-id="${b.id}" aria-pressed="${!!bagDone[b.id]}">${bagDone[b.id] ? CHECK : '<span class="dot"></span>'}${esc(b.name)}</button>`).join('')}
          <button class="bag-item bag-add" data-act="bag-new">+ 챙길 것</button>
        </div>
        ${db.bag.length ? '<button class="link-btn" data-act="bag-manage" style="align-self:flex-start">목록 고치기</button>' : ''}
      </section>
      <section class="section">
        <div class="row"><h2>${sel === t ? '오늘 일정' : esc(label(sel)) + ' 일정'}</h2><a class="link-btn" href="#calendar">캘린더에서 보기</a></div>
        ${evs.length ? evs.map(eventCard).join('') : '<p class="empty">일정이 없어요. 아래 + 로 추가해 보세요.</p>'}
        ${left ? `<a class="link-btn" href="#todo">남은 할 일 ${left}개 보기</a>` : ''}
      </section>`;
  }
  function eventCard(e) {
    return `<button class="event" data-act="event-edit" data-id="${e.id}">
      <div class="time"><b>${esc(e.start || '종일')}</b><span>${esc(e.end || '')}</span></div>
      <div class="bar"></div>
      <div class="body"><div class="title">${esc(e.title)}</div>
        <div class="meta"><span class="chip c-${catKey(e.cat)}">${esc(e.cat)}</span>${e.place ? `<span>${esc(e.place)}</span>` : ''}</div></div>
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
    const pass = (e) => ui.calCat === '전체' || e.cat === ui.calCat;
    let cells = '';
    for (let i = 0; i < rows * 7; i++) {
      const n = i - lead + 1;
      if (n < 1 || n > daysIn) { cells += '<span></span>'; continue; }
      const d = y + '-' + pad(m) + '-' + pad(n);
      const dots = eventsOn(d).filter(pass).slice(0, 3).map((e) => `<span class="dot c-${catKey(e.cat)}"></span>`).join('');
      const col = i % 7;
      cells += `<button class="cell ${col === 0 ? 'sun' : col === 6 ? 'sat' : ''} ${d === t ? 'today' : ''}" data-act="cal-day" data-date="${d}" aria-pressed="${d === ui.calDay}" aria-label="${esc(label(d))}"><span class="num">${n}</span><span class="dots">${dots}</span></button>`;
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
        ${['전체', ...CATS.map((c) => c.name)].map((n) => `<button class="pill ${n === '전체' ? '' : 'c-' + catKey(n)}" data-act="cal-cat" data-cat="${esc(n)}" aria-pressed="${ui.calCat === n}">${n === '전체' ? '' : '<span class="dot"></span>'}${esc(n)}</button>`).join('')}
      </div>
      <div class="cal">
        <div class="cal-head"><span class="sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="sat">토</span></div>
        <div class="cal-grid">${cells}</div>
      </div>
      <section class="section">
        <h2>${esc(label(ui.calDay))}${ui.calDay === t ? ' · 오늘' : ''}</h2>
        ${list.length ? list.map((e) => `<button class="mini" data-act="event-edit" data-id="${e.id}"><span class="dot c-${catKey(e.cat)}"></span><span class="t">${esc(e.start ? e.start + (e.end ? ' – ' + e.end : '') : '종일')}</span><span class="n">${esc(e.title)}</span><span class="chip c-${catKey(e.cat)}">${esc(e.cat)}</span></button>`).join('') : '<p class="empty">이날은 일정이 없어요.</p>'}
      </section>`;
  }

  // ---------- 투두 ----------
  function todoRow(x) {
    return `<div class="todo-wrap"><button class="todo-row ${x.done ? 'done' : ''}" data-act="todo-toggle" data-id="${x.id}" aria-pressed="${!!x.done}"><span class="check">${CHECK}</span><span class="txt">${esc(x.title)}</span></button><button class="edit" data-act="todo-edit" data-id="${x.id}" aria-label="${esc(x.title)} 고치기">${PEN}</button></div>`;
  }
  const leftText = (xs) => { const n = xs.filter((x) => !x.done).length; return xs.length ? (n ? n + '개 남음' : '다 했어요') : ''; };
  function viewTodo() {
    const done = db.todos.filter((x) => x.done).length;
    const quad = (qi) => {
      const q = QUADS[qi]; const its = db.todos.filter((x) => (x.quad || 0) === qi);
      return `<div class="quad c-${catKey(q.cat)}">
        <div class="row" style="align-items:flex-start"><div class="q-title">${q.title}</div><span class="q-left">${leftText(its)}</span></div>
        <div>${its.map(todoRow).join('')}</div>
        <button class="q-add" data-act="todo-new" data-quad="${qi}">+ 추가</button>
      </div>`;
    };
    const body = ui.todoView === '매트릭스' ? `
      <div class="matrix">
        <span></span><span class="axis">긴급함</span><span class="axis">긴급하지 않음</span>
        <span class="axis v">중요함</span>${quad(0)}${quad(1)}
        <span class="axis v">중요하지 않음</span>${quad(2)}${quad(3)}
      </div>` : `
      <div class="section">${SLOTS.map((s) => {
        const its = db.todos.filter((x) => (x.slot || '아침') === s.name);
        return `<div class="card slot">
          <div class="slot-head"><span class="slot-ico"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${s.icon}"/></svg></span>
          <div><b style="font-size:15px">${s.name}</b><div class="muted" style="font-size:12px">${s.range}</div></div><span class="muted" style="margin-left:auto">${leftText(its)}</span></div>
          ${its.length ? its.map(todoRow).join('') : '<p class="muted" style="margin:4px 0">아직 없어요.</p>'}
        </div>`;
      }).join('')}</div>`;
    return `
      <header class="head"><div><h1>할 일</h1></div></header>
      <div class="seg">${['매트릭스', '시간대'].map((n) => `<button data-act="todo-view" data-view="${n}" aria-pressed="${ui.todoView === n}">${n}</button>`).join('')}</div>
      ${body}
      ${done ? '<button class="link-btn" data-act="todo-clear" style="align-self:center">끝낸 일 지우기</button>' : ''}`;
  }

  // ---------- 루틴 ----------
  function viewRoutine() {
    const t = today(); const ws = weekStart(t);
    const days = [...Array(7)].map((_, i) => addDays(ws, i));
    const passed = days.filter((d) => d <= t);
    let done = 0;
    db.routines.forEach((r) => passed.forEach((d) => { if ((db.routineLog[d] || {})[r.id]) done++; }));
    const total = db.routines.length * passed.length;
    const ratio = total ? done / total : 0;
    const c = 2 * Math.PI * 38;
    const todayDone = db.routines.filter((r) => (db.routineLog[t] || {})[r.id]).length;
    return `
      <header class="head"><div><p>이번 주</p><h1>루틴</h1></div></header>
      <div class="card ring-card">
        <div class="ring"><svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label="이번 주 달성률 ${Math.round(ratio * 100)}퍼센트"><circle cx="44" cy="44" r="38" fill="none" stroke="var(--soft)" stroke-width="8"/><circle cx="44" cy="44" r="38" fill="none" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(c * ratio).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 44 44)"/></svg><b>${Math.round(ratio * 100)}%</b></div>
        <div><div style="font-size:15px;font-weight:700">이번 주 달성률</div><div class="muted" style="line-height:1.5">오늘은 ${todayDone} / ${db.routines.length}개 했어요.</div></div>
      </div>
      <section class="section">
        <div class="row"><h2>매일 하는 일</h2></div>
        ${db.routines.length ? db.routines.map((r) => {
          const on = !!(db.routineLog[t] || {})[r.id];
          return `<div class="card routine c-${catKey(r.cat)}">
            <div class="routine-top"><button class="name" data-act="routine-edit" data-id="${r.id}"><b>${esc(r.name)}</b><span>${esc(r.when || '')}</span></button>
            <button class="tick" data-act="routine-tick" data-id="${r.id}" aria-pressed="${on}" aria-label="${esc(r.name)} 오늘 완료">${CHECK.replace('width="14" height="14"', 'width="18" height="18"')}</button></div>
            <div class="week-dots">${days.map((d) => `<div><i class="${(db.routineLog[d] || {})[r.id] ? 'on' : ''} ${d === t ? 'today' : ''} ${d > t ? 'future' : ''}"></i>${WD[parse(d).getDay()]}</div>`).join('')}</div>
          </div>`;
        }).join('') : '<p class="empty">매일 하고 싶은 일을 + 로 추가해 보세요.</p>'}
      </section>`;
  }

  // ---------- 일기 ----------
  function viewDiary() {
    const d = ui.diaryDay;
    const e = db.diary[d] || {};
    const past = Object.keys(db.diary).filter((k) => k !== d).sort().reverse().slice(0, 10);
    const moodColor = (n) => (MOODS.find((m) => m[0] === n) || [, 'transparent'])[1];
    return `
      <header class="head"><div><p>${esc(label(d))}</p><h1>일기</h1></div>
        ${d !== today() ? '<div class="head-actions"><button class="btn ghost" data-act="diary-today" style="height:40px">오늘로</button></div>' : ''}</header>
      <div class="section">
        <p class="muted" style="margin:0">오늘 기분은 어땠어요?</p>
        <div class="moods">${MOODS.map(([n, col]) => `<button class="mood" data-act="mood" data-mood="${n}" aria-pressed="${e.mood === n}"><i style="background:${col}"></i>${n}</button>`).join('')}</div>
      </div>
      <form class="card diary-card" id="diary-form">
        <label for="d-title">오늘의 한 줄</label>
        <input id="d-title" name="title" value="${esc(e.title || '')}" placeholder="한 줄로 남겨 보세요" autocomplete="off">
        <hr>
        <textarea name="body" aria-label="일기 내용" placeholder="오늘 있었던 일을 적어 보세요">${esc(e.body || '')}</textarea>
        <div class="row" style="align-items:center"><span class="muted" id="d-count">${(e.body || '').length}자</span><button class="btn primary" type="submit" style="height:40px">저장</button></div>
      </form>
      <section class="section">
        <h2>지난 기록</h2>
        ${past.length ? past.map((k) => { const p = db.diary[k]; const dd = parse(k); return `<button class="past" data-act="diary-open" data-date="${k}"><div class="d"><b>${dd.getDate()}</b><span>${dd.getMonth() + 1}월 ${WD[dd.getDay()]}</span></div><div class="c"><b>${esc(p.title || '제목 없음')}</b><span>${esc((p.body || '').slice(0, 60))}</span></div><span class="dot" style="width:10px;height:10px;border-radius:5px;background:${moodColor(p.mood)}"></span></button>`; }).join('') : '<p class="empty">아직 지난 기록이 없어요.</p>'}
      </section>`;
  }

  // ---------- 설정 ----------
  function viewSettings() {
    return `
      <header class="head"><div><p>기록 관리</p><h1>설정</h1></div></header>
      <div class="card settings">
        <p class="muted" style="margin:0">기록은 이 기기의 브라우저에만 저장돼요. 기기를 바꾸거나 사파리 기록을 지우기 전에 백업 파일로 저장해 두세요.</p>
        <button class="btn primary" data-act="export">백업 파일 저장</button>
        <label class="btn ghost" style="display:flex;align-items:center;justify-content:center">백업 파일 불러오기<input type="file" accept="application/json" id="import" hidden></label>
      </div>
      <a class="link-btn" href="#today" style="align-self:center">오늘로 돌아가기</a>`;
  }

  // ---------- 그리기 ----------
  const VIEWS = { today: viewToday, calendar: viewCalendar, todo: viewTodo, routine: viewRoutine, diary: viewDiary, settings: viewSettings };
  function render() {
    const t = VIEWS[tab()] ? tab() : 'today';
    app.innerHTML = VIEWS[t]();
    document.querySelectorAll('.tabbar a').forEach((a) => { if (a.dataset.tab === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    fab.hidden = !['today', 'calendar', 'todo', 'routine'].includes(t);
    fab.setAttribute('aria-label', { today: '일정 추가', calendar: '일정 추가', todo: '할 일 추가', routine: '루틴 추가' }[t] || '추가하기');
    document.title = { today: '오늘', calendar: '캘린더', todo: '할 일', routine: '루틴', diary: '일기', settings: '설정' }[t] + ' · lune';
  }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

  // ---------- 입력 시트 ----------
  const sheet = document.getElementById('sheet');
  const sheetForm = document.getElementById('sheet-form');
  const sheetBody = document.getElementById('sheet-body');
  const sheetDel = document.getElementById('sheet-delete');
  let onSave = null, onDelete = null;
  const catOptions = (sel) => `<div class="opt-grid" role="radiogroup" aria-label="카테고리">${CATS.map((c) => `<label class="c-${c.key}"><input type="radio" name="cat" value="${c.name}" ${c.name === sel ? 'checked' : ''}><span><span class="dot"></span>${c.name}</span></label>`).join('')}</div>`;
  function openSheet(title, html, save, del) {
    document.getElementById('sheet-title').textContent = title;
    sheetBody.innerHTML = html;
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
      <label class="field"><span>날짜</span><input type="date" name="date" value="${e.date}" required></label>
      <div class="field-row"><label class="field"><span>시작</span><input type="time" name="start" value="${esc(e.start)}"></label><label class="field"><span>끝</span><input type="time" name="end" value="${esc(e.end)}"></label></div>
      <label class="field"><span>장소</span><input name="place" value="${esc(e.place)}" autocomplete="off"></label>
      <div class="field"><span>카테고리</span>${catOptions(e.cat)}</div>`,
      (f) => {
        if (!f.title.trim()) return false;
        const v = { title: f.title.trim(), date: f.date, start: f.start, end: f.end, place: f.place.trim(), cat: f.cat || '기본' };
        if (isNew) db.events.push(Object.assign({ id: uid() }, v)); else Object.assign(e, v);
        ui.picked = v.date; ui.calDay = v.date; ui.calMonth = v.date.slice(0, 7);
      },
      isNew ? null : () => { db.events = db.events.filter((x) => x.id !== e.id); });
  }
  function todoSheet(x, quad) {
    const isNew = !x; x = x || { title: '', cat: '기본', quad: quad || 0, slot: '아침' };
    openSheet(isNew ? '할 일 추가' : '할 일 고치기', `
      <label class="field"><span>할 일</span><input name="title" value="${esc(x.title)}" required autocomplete="off"></label>
      <div class="field"><span>어디에 둘까요?</span><div class="opt-grid">${QUADS.map((q, i) => `<label><input type="radio" name="quad" value="${i}" ${i === (x.quad || 0) ? 'checked' : ''}><span>${q.title}</span></label>`).join('')}</div></div>
      <div class="field"><span>언제 할까요?</span><div class="opt-grid">${SLOTS.map((s) => `<label><input type="radio" name="slot" value="${s.name}" ${s.name === (x.slot || '아침') ? 'checked' : ''}><span>${s.name}</span></label>`).join('')}</div></div>
      <div class="field"><span>카테고리</span>${catOptions(x.cat)}</div>`,
      (f) => {
        if (!f.title.trim()) return false;
        const v = { title: f.title.trim(), quad: Number(f.quad || 0), slot: f.slot || '아침', cat: f.cat || '기본' };
        if (isNew) db.todos.push(Object.assign({ id: uid(), done: false }, v)); else Object.assign(x, v);
      },
      isNew ? null : () => { db.todos = db.todos.filter((t) => t.id !== x.id); });
  }
  function routineSheet(r) {
    const isNew = !r; r = r || { name: '', when: '', cat: '기본' };
    openSheet(isNew ? '루틴 추가' : '루틴 고치기', `
      <label class="field"><span>이름</span><input name="name" value="${esc(r.name)}" required autocomplete="off"></label>
      <label class="field"><span>언제 (예: 아침, 자기 전)</span><input name="when" value="${esc(r.when)}" autocomplete="off"></label>
      <div class="field"><span>색</span>${catOptions(r.cat)}</div>`,
      (f) => {
        if (!f.name.trim()) return false;
        const v = { name: f.name.trim(), when: f.when.trim(), cat: f.cat || '기본' };
        if (isNew) db.routines.push(Object.assign({ id: uid() }, v)); else Object.assign(r, v);
      },
      isNew ? null : () => { db.routines = db.routines.filter((x) => x.id !== r.id); });
  }
  function bagSheet(b) {
    const isNew = !b; b = b || { name: '', cat: '기본' };
    openSheet(isNew ? '챙길 것 추가' : '챙길 것 고치기', `
      <label class="field"><span>이름</span><input name="name" value="${esc(b.name)}" required autocomplete="off"></label>
      <div class="field"><span>색</span>${catOptions(b.cat)}</div>`,
      (f) => {
        if (!f.name.trim()) return false;
        const v = { name: f.name.trim(), cat: f.cat || '기본' };
        if (isNew) db.bag.push(Object.assign({ id: uid() }, v)); else Object.assign(b, v);
      },
      isNew ? null : () => { db.bag = db.bag.filter((x) => x.id !== b.id); });
  }
  function bagManage() {
    openSheet('가방 속 목록', `<p class="muted" style="margin:0">고칠 항목을 눌러 주세요.</p><div class="bag">${db.bag.map((b) => `<button type="button" class="bag-item c-${catKey(b.cat)}" data-act="bag-edit" data-id="${b.id}"><span class="dot"></span>${esc(b.name)}</button>`).join('')}</div>`, () => {});
  }

  // ---------- 누르기 ----------
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act, id = el.dataset.id;
    const find = (arr) => arr.find((x) => x.id === id);
    switch (a) {
      case 'pick': ui.picked = el.dataset.date; break;
      case 'bag': { const m = db.bagDone[ui.picked] = db.bagDone[ui.picked] || {}; m[id] = !m[id]; save(); break; }
      case 'bag-new': bagSheet(); return;
      case 'bag-manage': bagManage(); return;
      case 'bag-edit': sheet.close(); bagSheet(find(db.bag)); return;
      case 'event-edit': eventSheet(find(db.events)); return;
      case 'month': { const [y, m] = ui.calMonth.split('-').map(Number); const d = new Date(y, m - 1 + Number(el.dataset.step), 1); ui.calMonth = d.getFullYear() + '-' + pad(d.getMonth() + 1); break; }
      case 'cal-day': ui.calDay = el.dataset.date; break;
      case 'cal-cat': ui.calCat = el.dataset.cat; break;
      case 'todo-view': ui.todoView = el.dataset.view; break;
      case 'todo-toggle': { const x = find(db.todos); x.done = !x.done; save(); break; }
      case 'todo-edit': todoSheet(find(db.todos)); return;
      case 'todo-new': todoSheet(null, Number(el.dataset.quad)); return;
      case 'todo-clear': if (!confirm('끝낸 일을 모두 지울까요?')) return; db.todos = db.todos.filter((x) => !x.done); save(); break;
      case 'routine-tick': { const t = today(); const m = db.routineLog[t] = db.routineLog[t] || {}; m[id] = !m[id]; save(); break; }
      case 'routine-edit': routineSheet(find(db.routines)); return;
      case 'mood': { const d = ui.diaryDay; db.diary[d] = Object.assign(db.diary[d] || {}, readDiary(), { mood: el.dataset.mood }); save(); break; }
      case 'diary-open': ui.diaryDay = el.dataset.date; window.scrollTo(0, 0); break;
      case 'diary-today': ui.diaryDay = today(); break;
      case 'export': exportData(); return;
      default: return;
    }
    render();
  });
  fab.addEventListener('click', () => {
    const t = tab();
    if (t === 'todo') todoSheet(); else if (t === 'routine') routineSheet(); else eventSheet(null, t === 'calendar' ? ui.calDay : ui.picked);
  });

  // 일기 저장
  function readDiary() { const f = document.getElementById('diary-form'); return f ? { title: f.title.value, body: f.body.value } : {}; }
  document.addEventListener('submit', (ev) => {
    if (ev.target.id !== 'diary-form') return;
    ev.preventDefault();
    const d = ui.diaryDay; const v = readDiary();
    if (!v.title.trim() && !v.body.trim() && !(db.diary[d] || {}).mood) { delete db.diary[d]; } else { db.diary[d] = Object.assign(db.diary[d] || {}, v); }
    save(); render();
    const b = document.querySelector('#diary-form .btn'); if (b) { b.textContent = '저장했어요'; setTimeout(() => { b.textContent = '저장'; }, 1500); }
  });
  document.addEventListener('input', (ev) => { if (ev.target.name === 'body' && ev.target.closest('#diary-form')) document.getElementById('d-count').textContent = ev.target.value.length + '자'; });

  // 백업
  function exportData() {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lune-백업-' + today() + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  document.addEventListener('change', (ev) => {
    if (ev.target.id !== 'import' || !ev.target.files[0]) return;
    ev.target.files[0].text().then((txt) => {
      const d = JSON.parse(txt);
      if (!d || !Array.isArray(d.events)) throw new Error('bad');
      if (!confirm('지금 기록을 백업 파일 내용으로 바꿀까요?')) return;
      db = Object.assign(blank(), d); save(); location.hash = '#today'; render();
    }).catch(() => alert('이 파일은 불러올 수 없어요.'));
  });

  // 날짜가 바뀌면 다시 그리기
  let lastDay = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== lastDay) { lastDay = today(); ui.picked = lastDay; ui.diaryDay = lastDay; render(); } });

  render();
})();
