// The talks that are running right now or still ahead of us, soonest first
function upcoming(talks, now, limit) {
  const sorted = talks.filter(talk => new Date(talk.end) > now);
  sorted.sort((a, b) => {
    if (a.start < b.start) {
      return -1;
    }
    if (a.start > b.start) {
      return 1;
    }
    return a.room.localeCompare(b.room);
  });
  return sorted.slice(0, limit);
}

module.exports = {
  upcoming,
};
