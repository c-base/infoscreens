require('isomorphic-fetch');
const { upcomingTalks } = require('../lib/pretalx');

// Schedule of the c-base assembly at 40c3, as published in ctalx (pretalx)
const scheduleUrl = process.env.CTALX_SCHEDULE_URL
  || 'https://ctalx.c-base.org/40c3/schedule/export/schedule.json';
const maxAge = 60 * 1000;
const defaultLimit = 6;
const maxLimit = 50;

let cache = {
  fetched: 0,
  schedule: null,
};

function getSchedule() {
  if (cache.fetched && Date.now() - cache.fetched < maxAge) {
    return Promise.resolve(cache.schedule);
  }
  return fetch(scheduleUrl, {
    timeout: 10000,
    headers: {
      accept: 'application/json',
    },
  })
    .then((res) => {
      if (res.status === 404) {
        // pretalx serves no export before the first schedule version is released
        return null;
      }
      if (res.status !== 200) {
        throw new Error(`Fetching ${scheduleUrl} failed with ${res.status}`);
      }
      return res.json();
    })
    .then((schedule) => {
      cache = {
        fetched: Date.now(),
        schedule,
      };
      return schedule;
    })
    .catch((err) => {
      if (cache.fetched) {
        // Rather show a slightly outdated schedule than nothing
        return cache.schedule;
      }
      throw err;
    });
}

module.exports = (router) => {
  router.get('/40c3/upcoming', async (ctx) => {
    let limit = parseInt(ctx.query.limit, 10);
    if (Number.isNaN(limit) || limit < 1) {
      limit = defaultLimit;
    }
    limit = Math.min(limit, maxLimit);

    let schedule;
    try {
      schedule = await getSchedule();
    } catch (err) {
      ctx.throw(502, err.message);
    }
    ctx.body = {
      published: !!schedule,
      events: upcomingTalks(schedule, new Date(), limit),
    };
  });
};
