// Helpers for the events feed of the CCC Fahrplan
// (https://fahrplan.events.ccc.de/congress/2026/fahrplan/favorites/events.json)

const origin = 'https://fahrplan.events.ccc.de';

function absoluteUrl(url) {
  if (!url) {
    return '';
  }
  try {
    return new URL(url, origin).toString();
  } catch (e) {
    return '';
  }
}

// Convert the feed into the same plain list of talks pretalx.flattenTalks gives
function flattenEvents(feed) {
  if (!feed || !feed.events || typeof feed.events !== 'object') {
    return [];
  }
  const talks = [];
  // Events come as an object keyed by id (a plain list is fine as well)
  Object.values(feed.events).forEach((event) => {
    if (!event || !event.name || !event.start) {
      return;
    }
    const start = new Date(event.start);
    if (Number.isNaN(start.getTime())) {
      return;
    }
    let end = new Date(event.end);
    if (Number.isNaN(end.getTime()) || end < start) {
      end = start;
    }
    talks.push({
      id: event.slug || event.id,
      title: event.name,
      subtitle: '',
      start: start.toISOString(),
      end: end.toISOString(),
      room: event.room || '',
      track: '',
      type: '',
      language: '',
      speakers: [],
      url: absoluteUrl(event.url),
    });
  });
  return talks;
}

module.exports = {
  flattenEvents,
};
