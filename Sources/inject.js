(() => {
  if (!['m.youtube.com', 'www.youtube.com'].includes(location.hostname)) return;

  // --- Background play: keep the page believing it is visible ---
  const fake = (name, value) => Object.defineProperty(document, name, { get: () => value, configurable: true });
  fake('hidden', false); fake('visibilityState', 'visible');
  fake('webkitHidden', false); fake('webkitVisibilityState', 'visible');
  for (const type of ['visibilitychange', 'webkitvisibilitychange']) {
    window.addEventListener(type, e => e.stopImmediatePropagation(), true);
  }

  // --- Adblock: strip ad data from player responses ---
  const AD_KEYS = ['adPlacements', 'adSlots', 'playerAds'];
  const strip = o => {
    if (o && typeof o === 'object') {
      for (const k of AD_KEYS) delete o[k];
      if (o.playerResponse) for (const k of AD_KEYS) delete o.playerResponse[k];
    }
    return o;
  };
  const parse = JSON.parse;
  JSON.parse = function (...args) { return strip(parse.apply(this, args)); };
  const json = Response.prototype.json;
  Response.prototype.json = function () { return json.call(this).then(strip); };
  let initial;
  Object.defineProperty(window, 'ytInitialPlayerResponse', {
    get: () => initial, set: v => { initial = strip(v); }, configurable: true
  });

  // --- Lock screen / CarPlay: previous and next instead of 10s skip ---
  const player = () => document.getElementById('movie_player');
  const click = sel => document.querySelector(sel)?.click();
  const next = () => player()?.nextVideo ? player().nextVideo() : click('.ytp-next-button');
  // Outside a playlist there is no previous video, so go back a page.
  const previous = () => {
    if (new URLSearchParams(location.search).has('list')) player()?.previousVideo?.();
    else history.back();
  };
  const ms = navigator.mediaSession;
  if (ms) {
    const set = ms.setActionHandler.bind(ms);
    const ours = { seekbackward: null, seekforward: null, previoustrack: previous, nexttrack: next };
    const apply = () => {
      for (const [action, handler] of Object.entries(ours)) {
        try { set(action, handler); } catch (_) {}
      }
    };
    // Stop the site from replacing these four.
    ms.setActionHandler = (action, handler) => action in ours ? apply() : set(action, handler);
    // WebKit and the site can reset them on a track change, so keep reapplying.
    for (const type of ['playing', 'loadedmetadata', 'durationchange']) {
      document.addEventListener(type, apply, true);
    }
    setInterval(apply, 1000);
  }

  // --- SponsorBlock ---
  const segments = new Map();
  document.addEventListener('timeupdate', e => {
    const video = e.target;
    const id = player()?.getVideoData?.()?.video_id;
    if (!id || document.querySelector('.ad-showing')) return;
    if (!segments.has(id)) {
      segments.set(id, []);
      const retry = () => setTimeout(() => segments.delete(id), 30000);
      window.webkit?.messageHandlers?.sponsorblock?.postMessage(id)
        .then(list => Array.isArray(list) ? segments.set(id, list) : retry(), retry);
    }
    for (const item of segments.get(id)) {
      if (item.actionType && item.actionType !== 'skip') continue;
      const [start, end] = item.segment;
      if (video.currentTime >= start && video.currentTime < end - 0.5) {
        video.currentTime = Math.min(end, video.duration || end);
        break;
      }
    }
  }, true);

  // --- Fallback: skip any ad that still gets through, hide promos ---
  setInterval(() => {
    const ad = document.querySelector('.html5-video-player.ad-showing video');
    if (ad && isFinite(ad.duration)) ad.currentTime = ad.duration;
    document.querySelector('.ytp-ad-skip-button, .ytp-skip-ad-button')?.click();
  }, 500);
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = 'ytm-promoted-sparkles-web-renderer, ytm-promoted-video-renderer, ytm-companion-ad-renderer, ad-slot-renderer, ytd-ad-slot-renderer { display: none !important; }';
    document.head.appendChild(style);
  });
})();
