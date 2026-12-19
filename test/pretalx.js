const assert = require('assert');
const { parseDuration, flattenTalks, upcomingTalks } = require('../server/lib/pretalx');

// Shaped like pretalx' schedule/export/schedule.json
const schedule = {
  schedule: {
    conference: {
      acronym: '40c3',
      days: [
        {
          index: 1,
          date: '2026-12-27',
          rooms: {
            Mainhall: [
              {
                code: 'AAA111',
                date: '2026-12-27T11:00:00+01:00',
                duration: '01:00',
                room: 'Mainhall',
                title: 'Opening',
                track: 'c-base',
                persons: [{ public_name: 'Alice' }, { name: 'Bob' }],
              },
              {
                code: 'BBB222',
                date: '2026-12-27T14:00:00+01:00',
                duration: '00:30',
                room: 'Mainhall',
                title: 'Afternoon talk',
                persons: [],
              },
            ],
            Workshop: [
              {
                code: 'CCC333',
                date: '2026-12-27T11:30:00+01:00',
                duration: '02:00',
                room: 'Workshop',
                title: 'Soldering',
              },
              {
                code: 'broken',
                title: 'Not scheduled yet',
              },
            ],
          },
        },
        {
          index: 2,
          date: '2026-12-28',
          rooms: {
            Mainhall: [
              {
                code: 'DDD444',
                date: '2026-12-28T10:00:00+01:00',
                duration: '00:45',
                room: 'Mainhall',
                title: 'Day two',
              },
            ],
          },
        },
      ],
    },
  },
};

assert.strictEqual(parseDuration('01:30'), 90 * 60 * 1000);
assert.strictEqual(parseDuration('1:00:15'), ((24 * 60) + 15) * 60 * 1000);
assert.strictEqual(parseDuration(undefined), 0);
assert.strictEqual(parseDuration('soon'), 0);

const all = flattenTalks(schedule);
assert.strictEqual(all.length, 4, 'unscheduled slots are skipped');
assert.deepStrictEqual(all[0], {
  id: 'AAA111',
  title: 'Opening',
  subtitle: '',
  start: '2026-12-27T10:00:00.000Z',
  end: '2026-12-27T11:00:00.000Z',
  room: 'Mainhall',
  track: 'c-base',
  type: '',
  language: '',
  speakers: ['Alice', 'Bob'],
  url: '',
});

const titles = (now, limit) => upcomingTalks(schedule, new Date(now), limit)
  .map(talk => talk.title);

// Before the event everything is still ahead, in chronological order
assert.deepStrictEqual(titles('2026-12-20T12:00:00+01:00', 10), [
  'Opening', 'Soldering', 'Afternoon talk', 'Day two',
]);
// The limit keeps only what is coming up next
assert.deepStrictEqual(titles('2026-12-20T12:00:00+01:00', 2), ['Opening', 'Soldering']);
// Running talks stay, finished ones are dropped
assert.deepStrictEqual(titles('2026-12-27T12:15:00+01:00', 10), [
  'Soldering', 'Afternoon talk', 'Day two',
]);
// A talk is gone the moment it ends
assert.deepStrictEqual(titles('2026-12-27T14:30:00+01:00', 10), ['Day two']);
assert.deepStrictEqual(titles('2026-12-31T00:00:00+01:00', 10), []);

// No published schedule yet
assert.deepStrictEqual(upcomingTalks(null, new Date(), 10), []);
assert.deepStrictEqual(upcomingTalks({}, new Date(), 10), []);
