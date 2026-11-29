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
  const next = () => player()?.nextVideo?.();
  // Outside a playlist there is no previous video, so go back a page.
  const previous = () => {
    if (new URLSearchParams(location.search).has('list')) player()?.previousVideo?.();
    else history.back();
  };
  const ms = navigator.mediaSession;
  if (ms) {
    const set = ms.setActionHandler.bind(ms);
    const apply = () => {
      for (const [action, handler] of [
        ['seekbackward', null], ['seekforward', null],
        ['previoustrack', previous],
        ['nexttrack', next]
      ]) { try { set(action, handler); } catch (_) {} }
    };
    // Stop the site from putting the 10s buttons back.
    ms.setActionHandler = (action, handler) => {
      if (['seekbackward', 'seekforward', 'previoustrack', 'nexttrack'].includes(action)) return apply();
      set(action, handler);
    };
    document.addEventListener('playing', apply, true);
  }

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
