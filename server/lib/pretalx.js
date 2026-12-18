// Helpers for reading the frab-compatible schedule export of a pretalx event
// (https://<host>/<event>/schedule/export/schedule.json)

// Durations are given as "HH:MM", or "D:HH:MM" for very long sessions
function parseDuration(duration) {
  const parts = `${duration || ''}`.split(':').map(val => parseInt(val, 10));
  if (!parts.length || parts.some(Number.isNaN)) {
    return 0;
  }
  const minutes = parts.pop();
  const hours = parts.pop() || 0;
  const days = parts.pop() || 0;
  return (((days * 24) + hours) * 60 + minutes) * 60 * 1000;
}

function getDays(schedule) {
  if (!schedule || !schedule.schedule || !schedule.schedule.conference) {
    return [];
  }
  return schedule.schedule.conference.days || [];
}

// Flatten the day -> room -> talk structure into a plain list of talks
function flattenTalks(schedule) {
  const talks = [];
  getDays(schedule).forEach((day) => {
    const rooms = day.rooms || {};
    Object.keys(rooms).forEach((room) => {
      (rooms[room] || []).forEach((slot) => {
        if (!slot || !slot.date || !slot.title) {
          return;
        }
        const start = new Date(slot.date);
        if (Number.isNaN(start.getTime())) {
          return;
        }
        const end = new Date(start.getTime() + parseDuration(slot.duration));
        talks.push({
          id: slot.code || slot.guid || slot.id,
          title: slot.title,
          subtitle: slot.subtitle || '',
          start: start.toISOString(),
          end: end.toISOString(),
          room: slot.room || room,
          track: slot.track || '',
          type: slot.type || '',
          language: slot.language || '',
          speakers: (slot.persons || [])
            .map(person => person.public_name || person.name)
            .filter(name => !!name),
          url: slot.url || '',
        });
      });
    });
  });
  return talks;
}

// The talks that are running right now or still ahead of us, soonest first
function upcomingTalks(schedule, now, limit) {
  const talks = flattenTalks(schedule)
    .filter(talk => new Date(talk.end) > now);
  talks.sort((a, b) => {
    if (a.start < b.start) {
      return -1;
    }
    if (a.start > b.start) {
      return 1;
    }
    return a.room.localeCompare(b.room);
  });
  return talks.slice(0, limit);
}

module.exports = {
  parseDuration,
  flattenTalks,
  upcomingTalks,
};
