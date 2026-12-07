// Cookieless analytics for the static pages (homepage, writing room, voice test).
// - PostHog with in-memory identity only: no cookies, nothing stored, a new
//   anonymous id on every page load, no session recording, no autocapture.
// - Vercel Web Analytics page views (also cookieless).
// Never pass anything a visitor wrote into track(): event names and small
// labels only.
(function () {
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    window.track = function () {};
    return;
  }

  // Vercel Web Analytics
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  var v = document.createElement("script");
  v.defer = true;
  v.src = "/_vercel/insights/script.js";
  document.head.appendChild(v);

  // PostHog loader snippet (official array.js stub)
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  posthog.init("phc_nH4KoVzqtUidwPdSU8AVJ57ib3z3eYb4mTfCzdH2UYDo", {
    api_host: "/ingest",
    ui_host: "https://eu.posthog.com",
    persistence: "memory",
    person_profiles: "identified_only",
    autocapture: false,
    capture_pageview: true,
    capture_pageleave: true,
    disable_session_recording: true,
    disable_surveys: true,
  });

  // Same page, same anonymous id, so steps within one visit link up.
  window.track = function (name, props) {
    try { posthog.capture(name, props || {}); } catch (e) {}
  };
})();
