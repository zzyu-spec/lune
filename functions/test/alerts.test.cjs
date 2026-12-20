'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { due, zoned } = require('../alerts.js');
const TZ = 'Asia/Seoul';
const at = (d, hm) => zoned(d, hm, TZ);

test('서울 시각 계산', () => {
  assert.strictEqual(new Date(at('2026-12-20', '09:00')).toISOString(), '2026-12-20T00:00:00.000Z');
});

test('일정: 몇 분 전, 그날 정한 시간, 하루 전, 종일', () => {
  const db = { events: [
    { id: 'a', title: '회의', date: '2026-12-21', start: '10:00', alert: '30' },
    { id: 'b', title: '병원', date: '2026-12-21', start: '15:00', alert: 'at:08:00' },
    { id: 'c', title: '여행', date: '2026-12-22', start: '', alert: '1440' },
    { id: 'd', title: '알림 없음', date: '2026-12-21', start: '10:00', alert: '' }
  ] };
  const all = due(db, at('2026-12-20', '23:00'), at('2026-12-21', '23:00'), TZ);
  assert.deepStrictEqual(all.map((m) => [m.title, new Date(m.at).toISOString()]), [
    ['병원', '2026-12-20T23:00:00.000Z'],
    ['회의', '2026-12-21T00:30:00.000Z'],
    ['여행', '2026-12-21T00:00:00.000Z']
  ].sort((p, q) => p[1].localeCompare(q[1])));
});

test('반복 일정은 건너뛴 날을 빼고 날마다', () => {
  const db = { events: [{ id: 'r', title: '요가', date: '2026-12-01', start: '19:00', alert: '0', repeat: { type: 'weekly', days: [1, 3] }, skip: ['2026-12-23'] }] };
  const list = due(db, at('2026-12-20', '00:00'), at('2026-12-25', '00:00'), TZ);
  // due() looks at yesterday..+2 from "from", so only the 21st falls in range here
  assert.deepStrictEqual(list.map((m) => m.date), ['2026-12-21']);
});

test('할 일: 시간 있는 것만, 끝낸 건 빼고, 마감만 있으면 마감 날', () => {
  const db = { todos: [
    { id: '1', title: '약 먹기', date: '2026-12-20', time: '21:00', done: false },
    { id: '2', title: '끝냄', date: '2026-12-20', time: '21:00', done: true },
    { id: '3', title: '보고서', date: '', due: '2026-12-20', time: '18:00', done: false },
    { id: '4', title: '시간 없음', date: '2026-12-20', done: false },
    { id: '5', title: '물', date: '2026-12-01', time: '12:00', repeat: { type: 'daily' }, doneOn: { '2026-12-20': true } }
  ], deleted: {} };
  const list = due(db, at('2026-12-20', '00:00'), at('2026-12-20', '23:59'), TZ);
  assert.deepStrictEqual(list.map((m) => m.title), ['보고서', '약 먹기']);
  assert.match(list[0].body, /마감 오늘/);
});

test('지운 항목은 알리지 않아요', () => {
  const db = { todos: [{ id: 'x', title: '지움', date: '2026-12-20', time: '10:00' }], deleted: { x: 1 } };
  assert.strictEqual(due(db, at('2026-12-20', '00:00'), at('2026-12-20', '23:00'), TZ).length, 0);
});
