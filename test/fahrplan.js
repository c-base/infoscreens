const assert = require('assert');
const { flattenEvents } = require('../server/lib/fahrplan');
const { upcoming } = require('../server/lib/schedule');

// Shaped like the Fahrplan's favorites/events.json
const feed = {
  conference: '40c3',
  schedule: 'fahrplan',
  timezone: 'Europe/Berlin',
  events: [
    {
      id: '67fc59ed',
      slug: '40c3-2576-40c3-opening-ceremony',
      url: '/congress/2026/fahrplan/event/40c3-2576-40c3-opening-ceremony/',
      name: '40C3: Opening Ceremony',
      start: '2026-12-27T11:00:00+01:00',
      end: '2026-12-27T11:30:00+01:00',
      room: 'access',
    },
    {
      id: 'b',
      slug: '40c3-2578-lightning-talks',
      url: '/congress/2026/fahrplan/event/40c3-2578-lightning-talks/',
      name: 'Lightning Talks',
      start: '2026-12-28T20:00:00+01:00',
      end: '2026-12-28T21:00:00+01:00',
      room: 'access',
    },
    // Without an end the event counts as instantaneous
    {
      id: 'c',
      name: 'No end given',
      start: '2026-12-27T12:00:00+01:00',
      room: 'other',
    },
    { id: 'd', name: 'No start' },
    { id: 'e', name: 'Bad start', start: 'tomorrow-ish' },
    { id: 'f', start: '2026-12-27T13:00:00+01:00' },
  ],
};

// The real feed keys its events by id
const keyed = { ...feed, events: {} };
feed.events.forEach((event, i) => { keyed.events[`key-${i}`] = event; });
assert.deepStrictEqual(flattenEvents(keyed), flattenEvents(feed));

const talks = flattenEvents(feed);
assert.deepStrictEqual(talks.map(talk => talk.title), [
  '40C3: Opening Ceremony', 'Lightning Talks', 'No end given',
]);
assert.deepStrictEqual(talks[0], {
  id: '40c3-2576-40c3-opening-ceremony',
  title: '40C3: Opening Ceremony',
  subtitle: '',
  start: '2026-12-27T10:00:00.000Z',
  end: '2026-12-27T10:30:00.000Z',
  room: 'access',
  track: '',
  type: '',
  language: '',
  speakers: [],
  url: 'https://fahrplan.events.ccc.de/congress/2026/fahrplan/event/40c3-2576-40c3-opening-ceremony/',
});
assert.strictEqual(talks[2].end, talks[2].start);
assert.strictEqual(talks[2].url, '');

assert.deepStrictEqual(flattenEvents(null), []);
assert.deepStrictEqual(flattenEvents({}), []);
assert.deepStrictEqual(flattenEvents({ events: 'nope' }), []);
assert.deepStrictEqual(flattenEvents({ events: null }), []);

// Feeds of different sources can be merged into one timeline
const pretalxTalk = {
  title: 'c-base talk',
  start: '2026-12-27T10:15:00.000Z',
  end: '2026-12-27T11:15:00.000Z',
  room: 'Workshop',
};
const titles = (now, limit) => upcoming(talks.concat(pretalxTalk), new Date(now), limit)
  .map(talk => talk.title);
assert.deepStrictEqual(titles('2026-12-20T00:00:00Z', 10), [
  '40C3: Opening Ceremony', 'c-base talk', 'No end given', 'Lightning Talks',
]);
assert.deepStrictEqual(titles('2026-12-27T10:20:00Z', 2), ['40C3: Opening Ceremony', 'c-base talk']);
// An instantaneous event is gone once its time has passed
assert.deepStrictEqual(titles('2026-12-27T11:30:00Z', 10), ['Lightning Talks']);
