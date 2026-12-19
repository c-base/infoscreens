require('isomorphic-fetch');
const pretalx = require('../lib/pretalx');
const fahrplan = require('../lib/fahrplan');
const { upcoming } = require('../lib/schedule');

const maxAge = 60 * 1000;
const defaultLimit = 6;
const maxLimit = 50;

// Fetches a JSON document, cached for a minute. Serves the last good copy if
// the upstream fails, rather show a slightly outdated schedule than nothing.
function createSource(url, flatten) {
  let cache = {
    fetched: 0,
    data: null,
  };
  const load = () => {
    if (cache.fetched && Date.now() - cache.fetched < maxAge) {
      return Promise.resolve(cache.data);
    }
    return fetch(url, {
      timeout: 10000,
      headers: {
        accept: 'application/json',
      },
    })
      .then((res) => {
        if (res.status === 404) {
          // Nothing published yet. pretalx serves no export before the first
          // schedule version is released.
          return null;
        }
        if (res.status !== 200) {
          throw new Error(`Fetching ${url} failed with ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        cache = {
          fetched: Date.now(),
          data,
        };
        return data;
      })
      .catch((err) => {
        if (cache.fetched) {
          return cache.data;
        }
        throw err;
      });
  };
  return { load, flatten };
}

const sources = {
  // The c-base assembly, as published in ctalx (pretalx)
  ctalx: createSource(
    process.env.CTALX_SCHEDULE_URL
      || 'https://ctalx.c-base.org/40c3/schedule/export/schedule.json',
    pretalx.flattenTalks,
  ),
  // The congress program
  fahrplan: createSource(
    process.env.FAHRPLAN_EVENTS_URL
      || 'https://fahrplan.events.ccc.de/congress/2026/fahrplan/favorites/events.json',
    fahrplan.flattenEvents,
  ),
};

module.exports = (router) => {
  router.get('/40c3/upcoming', async (ctx) => {
    let limit = parseInt(ctx.query.limit, 10);
    if (Number.isNaN(limit) || limit < 1) {
      limit = defaultLimit;
    }
    limit = Math.min(limit, maxLimit);

    // All sources unless asked for a specific one
    const requested = ctx.query.source;
    if (requested && !Object.prototype.hasOwnProperty.call(sources, requested)) {
      ctx.throw(400, `Unknown source, use one of: ${Object.keys(sources).join(', ')}`);
    }
    const names = requested ? [requested] : Object.keys(sources);

    const results = await Promise.all(names.map(name => sources[name].load()
      .then(data => ({ name, data }), error => ({ name, error }))));

    const failed = results.filter(result => result.error);
    if (failed.length === results.length) {
      ctx.throw(502, failed.map(result => result.error.message).join('; '));
    }

    // One source being down must not take down the others
    let talks = [];
    results.filter(result => !result.error).forEach((result) => {
      sources[result.name].flatten(result.data).forEach((talk) => {
        talks.push(Object.assign({ source: result.name }, talk));
      });
    });
    talks = upcoming(talks, new Date(), limit);

    ctx.body = {
      published: results.some(result => !result.error && !!result.data),
      events: talks,
    };
  });
};
