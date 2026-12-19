import dateformat from 'dateformat';
import '../elements/time';

const refreshInterval = 30000;
const defaultLimit = 6;

function getLimit() {
  const match = window.location.search.match(/[?&]limit=(\d+)/);
  if (!match) {
    return defaultLimit;
  }
  return parseInt(match[1], 10) || defaultLimit;
}

function getSource() {
  const match = window.location.search.match(/[?&]source=(\w+)/);
  return match ? match[1] : '';
}

function getEvents(limit) {
  const source = getSource();
  const query = source ? `&source=${source}` : '';
  return fetch(`../40c3/upcoming?limit=${limit}${query}`)
    .then((res) => {
      if (res.status !== 200) {
        throw new Error(`Fetching upcoming events failed with ${res.status}`);
      }
      return res.json();
    });
}

function getStatus(event, now) {
  const start = new Date(event.start);
  if (start <= now) {
    return {
      label: 'Now',
      className: 'ongoing',
    };
  }
  const minutes = Math.ceil((start - now) / 60000);
  if (minutes <= 60) {
    return {
      label: `in ${minutes} min`,
      className: 'soon',
    };
  }
  if (start.toDateString() === now.toDateString()) {
    return {
      label: 'Today',
      className: 'today',
    };
  }
  return {
    label: dateformat(start, 'ddd dd.mm.'),
    className: 'later',
  };
}

function element(tagName, className, text) {
  const el = document.createElement(tagName);
  el.className = className;
  if (text) {
    // Titles and names are user-submitted, never treat them as HTML
    el.textContent = text;
  }
  return el;
}

function renderEvent(event, now) {
  const status = getStatus(event, now);
  const row = element('div', `event ${status.className}`);
  row.appendChild(element('div', 'status', status.label));
  row.appendChild(element('div', 'time', dateformat(new Date(event.start), 'HH:MM')));

  const details = element('div', 'details');
  details.appendChild(element('div', 'title', event.title));
  const meta = [event.speakers.join(', '), event.track].filter(val => !!val);
  if (meta.length) {
    details.appendChild(element('div', 'meta', meta.join(' · ')));
  }
  row.appendChild(details);

  row.appendChild(element('div', 'room', event.room));
  return row;
}

function renderMessage(container, message) {
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
  container.appendChild(element('p', 'message', message));
}

// Wrapped titles make rows taller, so drop the last rows that no longer fit
function fitRows(container) {
  while (container.children.length > 1 && container.scrollHeight > container.clientHeight) {
    container.removeChild(container.lastChild);
  }
}

let loaded = false;
function render() {
  const container = document.getElementById('events');
  return getEvents(getLimit())
    .then((result) => {
      loaded = true;
      if (!result.events.length) {
        renderMessage(container, result.published
          ? 'No more events coming up'
          : 'Schedule has not been published yet');
        return;
      }
      const now = new Date();
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
      result.events.forEach((event) => {
        container.appendChild(renderEvent(event, now));
      });
      fitRows(container);
    })
    .catch(() => {
      if (loaded) {
        // Keep showing what we got earlier
        return;
      }
      renderMessage(container, 'Schedule is not available right now');
    });
}

function onPageReady() {
  window.removeEventListener('load', onPageReady, false);
  render();
  setInterval(render, refreshInterval);
}
window.addEventListener('load', onPageReady, false);
