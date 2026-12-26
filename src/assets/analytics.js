/* ==================================================================
   PostHog. This is a multi-page site, so pageviews fire naturally on
   each document load — no SPA router hooks needed. Requests go through
   the /ingest rewrite in vercel.json so they survive content blockers.
   The phc_ key is a public project token and is safe in client code.
   ================================================================== */

/* Local development never touches production analytics. */
const isLocal = ['localhost', '127.0.0.1', ''].includes(window.location.hostname)

const POSTHOG_KEY = 'phc_nmVqC5zreWCqzBiNtTXM4PzafGjax8bHs5nUpUNzsNS6'
const POSTHOG_UI_HOST = 'https://us.posthog.com'

/* Official posthog-js loader snippet: stubs the API so calls made before
   array.js finishes downloading are queued rather than dropped. */
!(function (t, e) {
  var o, n, p, r
  e.__SV ||
    ((window.posthog = e),
    (e._i = []),
    (e.init = function (i, s, a) {
      function g(t, e) {
        var o = e.split('.')
        2 == o.length && ((t = t[o[0]]), (e = o[1])),
          (t[e] = function () {
            t.push([e].concat(Array.prototype.slice.call(arguments, 0)))
          })
      }
      ;((p = t.createElement('script')).type = 'text/javascript'),
        (p.crossOrigin = 'anonymous'),
        (p.async = !0),
        (p.src = s.api_host.replace('.i.posthog.com', '-assets.i.posthog.com') + '/static/array.js'),
        (o = t.getElementsByTagName('script')[0]).parentNode.insertBefore(p, o)
      var u = e
      for (
        void 0 !== a ? (u = e[a] = []) : (a = 'posthog'),
          u.people = u.people || [],
          u.toString = function (t) {
            var e = 'posthog'
            return 'posthog' !== a && (e += '.' + a), t || (e += ' (stub)'), e
          },
          u.people.toString = function () {
            return u.toString(1) + '.people (stub)'
          },
          n =
            'init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug'.split(
              ' '
            ),
          r = 0;
        r < n.length;
        r++
      )
        g(u, n[r])
      e._i.push([i, s, a])
    }),
    (e.__SV = 1))
})(document, window.posthog || [])

if (!isLocal) {
  posthog.init(POSTHOG_KEY, {
    api_host: '/ingest',
    ui_host: POSTHOG_UI_HOST,
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: true,
    person_profiles: 'identified_only',
  })
  posthog.capture('$pageview', { $current_url: window.location.href, path: window.location.pathname })

  /* Vercel Analytics. The script is served by Vercel itself. */
  window.va = window.va || ((...args) => (window.vaq = window.vaq || []).push(args))
  const insights = document.createElement('script')
  insights.src = '/_vercel/insights/script.js'
  insights.defer = true
  document.head.appendChild(insights)

  import('https://cdn.jsdelivr.net/npm/web-vitals@3.5.2/dist/web-vitals.js')
    .then((vitals) => {
      const report = ({ id, name, value, rating }) =>
        posthog.capture('web_vital_reported', { id, name, value, rating, path: window.location.pathname })
      for (const on of ['onCLS', 'onFID', 'onFCP', 'onLCP', 'onTTFB', 'onINP']) vitals[on](report)
    })
    .catch(() => {})
}

/* Outbound and internal link clicks, labelled well enough to read in a
   funnel without opening the recording. */
function linkKind(anchor) {
  if (anchor.protocol === 'mailto:') return 'email'
  if (anchor.origin === window.location.origin) return 'internal'
  return 'external'
}

document.addEventListener('click', (event) => {
  if (isLocal) return
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!anchor) return

  posthog.capture('portfolio_link_clicked', {
    href: anchor.href,
    label: (anchor.getAttribute('aria-label') || anchor.textContent)?.trim().slice(0, 80),
    kind: linkKind(anchor),
    path: window.location.pathname,
  })
})
