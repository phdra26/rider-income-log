/* 배달 라이더 운행·수입 일지 — 웹 버전 전용 Service Worker (오프라인)
 *
 * - 등록 범위: ./ (https://phdra26.github.io/rider-income-log/) 밖은 건드리지 않는다.
 * - 캐시 이름은 모두 'phdra-income-log-' 접두사를 쓴다. 같은 도메인의 협회 홈페이지 캐시는 삭제하지 않는다.
 * - 페이지 열기: 인터넷 먼저(cache: 'no-cache', 3초 제한) → 안 되면 저장본.
 * - 새 버전은 waiting 상태로 대기하고, 페이지의 [새로고침] 버튼이 보낸 SKIP_WAITING 때만 교체된다.
 * - localStorage(phdra_log_*)는 이 파일에서 전혀 다루지 않는다.
 */
'use strict';

const SW_BUILD = '2027-01-03.6';
const CACHE_PREFIX = 'phdra-income-log-';
const APP_CACHE = 'phdra-income-log-v17';
const FONT_CACHE = 'phdra-income-log-font-v1';
const NETWORK_TIMEOUT_MS = 3000;

const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

const FONT_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const ANALYTICS_HOSTS = ['googletagmanager.com', 'google-analytics.com', 'analytics.google.com'];

function isHostMatch(hostname, list) {
  for (let i = 0; i < list.length; i++) {
    const h = list[i];
    if (hostname === h || hostname.endsWith('.' + h)) return true;
  }
  return false;
}

function scopePath() {
  try { return new URL(self.registration.scope).pathname; } catch (e) { return new URL('./', self.location.href).pathname; }
}

function isInScope(pathname) {
  return pathname.indexOf(scopePath()) === 0;
}

/* 앱 화면(./ 또는 ./index.html) 요청만 앱 셸로 본다.
 * req.mode === 'navigate' 를 조건에 넣지 않는다: 주소창으로 sw.js·README.md·icon-512.png 등을
 * 직접 열어도 앱 화면 캐시(./index.html)를 덮어쓰지 않게 하기 위해서다.
 * ?v=1 같은 쿼리스트링은 url.pathname 에 포함되지 않으므로 그대로 앱 화면으로 처리된다. */
function isAppShellRequest(req, url) {
  const sp = scopePath();
  return url.pathname === sp || url.pathname === sp + 'index.html';
}

function isHtmlResponse(res) {
  try {
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    return ct.indexOf('text/html') !== -1;
  } catch (e) { return false; }
}

/* ---------- install: 핵심 파일 미리 저장 ---------- */
self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    try {
      const cache = await caches.open(APP_CACHE);
      /* 개별 실패가 있어도 전체 설치가 깨지지 않게 하나씩 시도한다. */
      for (let i = 0; i < PRECACHE.length; i++) {
        const u = PRECACHE[i];
        try {
          await cache.add(new Request(u, { cache: 'reload' }));
        } catch (e) {
          /* 이 자산만 건너뛴다 */
        }
      }
      /* 핵심 자산(앱 화면을 이루는 ./ 와 ./index.html)이 둘 다 실제로 저장됐는지 검증한다.
       * 하나라도 없으면(네트워크 실패·404·부분 저장 등) 새 캐시를 지우고 설치를 실패 처리해
       * 기존 활성 서비스워커와 기존 캐시가 그대로 남게 한다. */
      let hasRoot = false;
      let hasIndex = false;
      try { hasRoot = !!(await cache.match('./', { ignoreSearch: true })); } catch (e) {}
      try { hasIndex = !!(await cache.match('./index.html', { ignoreSearch: true })); } catch (e) {}
      if (!hasRoot || !hasIndex) {
        throw new Error('핵심 자산을 저장하지 못했습니다 (' + (!hasRoot ? './ 누락 ' : '') + (!hasIndex ? './index.html 누락' : '') + ')');
      }
    } catch (err) {
      try { await caches.delete(APP_CACHE); } catch (e) {}
      throw new Error('[sw ' + SW_BUILD + '] 설치 실패: ' + (err && err.message ? err.message : err));
    }
    /* skipWaiting()을 부르지 않는다 → 새 SW는 waiting 으로 대기하고, 사용자가 [새로고침]을 누를 때만 교체 */
  })());
});

/* ---------- activate: 전용 접두사 옛 캐시만 정리 ---------- */
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(function (key) {
        if (key.indexOf(CACHE_PREFIX) === 0 && key !== APP_CACHE && key !== FONT_CACHE) {
          return caches.delete(key);
        }
        return null;
      }));
    } catch (e) {}
    /* clients.claim()을 부르지 않는다: 입력 중인 화면을 자동으로 새 SW로 바꾸지 않음 */
  })());
});

/* ---------- message: [새로고침] 버튼 → 교체 ---------- */
self.addEventListener('message', function (event) {
  const data = event.data;
  if (data && data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

/* ---------- helpers ---------- */
async function matchSavedPage(req) {
  const cache = await caches.open(APP_CACHE);
  let hit = await cache.match('./index.html', { ignoreSearch: true });
  if (!hit) hit = await cache.match('./', { ignoreSearch: true });
  if (!hit) hit = await cache.match(req, { ignoreSearch: true });
  return hit || undefined;
}

function offlineFallbackPage() {
  return new Response(
    '<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>인터넷 연결 필요</title></head>' +
    '<body style="font-family:system-ui,sans-serif;padding:24px;line-height:1.6"><h1 style="font-size:18px">오프라인 상태예요</h1>' +
    '<p>아직 저장된 화면이 없어요. 인터넷에 연결한 뒤 한 번 열어 주세요. 기록은 이 폰에 그대로 남아 있어요.</p></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

/* 페이지 열기: 인터넷 먼저(3초 제한) → 안 되면 저장본 */
async function handlePage(req) {
  const cache = await caches.open(APP_CACHE);
  const network = fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }))
    .then(function (res) {
      /* 정상 응답(200)이면서 Content-Type 이 text/html 일 때만 저장본을 바꾼다.
       * 404·500 등 오류 응답과, text/plain·application/javascript 같은 비-HTML 200 응답은 캐시하지 않는다. */
      if (res && res.ok && res.status === 200 && isHtmlResponse(res)) {
        try {
          cache.put('./index.html', res.clone()).catch(function () {});
          cache.put('./', res.clone()).catch(function () {});
        } catch (e) {}
      }
      return res;
    });

  let timer = null;
  const timeout = new Promise(function (resolve) {
    timer = setTimeout(function () { resolve('__TIMEOUT__'); }, NETWORK_TIMEOUT_MS);
  });

  let result;
  try {
    result = await Promise.race([network, timeout]);
  } catch (e) {
    result = '__NETWORK_ERROR__';
  }
  if (timer) clearTimeout(timer);
  if (typeof network.catch === 'function') network.catch(function () {});

  if (result === '__TIMEOUT__') {
    /* 3초 안에 응답이 없으면 저장본을 보여 준다. 저장본이 없으면 기다리던 응답을 그대로 쓴다. */
    const saved = await matchSavedPage(req);
    if (saved) return saved;
    try { return await network; } catch (e) { return offlineFallbackPage(); }
  }
  if (result === '__NETWORK_ERROR__') {
    const saved = await matchSavedPage(req);
    if (saved) return saved;
    return offlineFallbackPage();
  }
  /* 정상 응답(200)이 아니면(404·500 등) 저장본이 있을 때 저장본을 먼저 보여 준다.
   * 저장본이 없을 때만 원래 오류 응답을 그대로 돌려준다. */
  if (!result || !result.ok || result.status !== 200) {
    const saved = await matchSavedPage(req);
    if (saved) return saved;
  }
  return result;
}

/* 같은 출처·같은 scope 안의 정적 파일(manifest·아이콘 등): 저장본 먼저, 없으면 인터넷 */
async function handleSameOrigin(req) {
  const cache = await caches.open(APP_CACHE);
  let saved = null;
  try { saved = await cache.match(req, { ignoreSearch: true }); } catch (e) {}
  if (saved) return saved;
  try {
    const res = await fetch(req);
    if (res && res.ok && res.status === 200) {
      try { cache.put(req, res.clone()).catch(function () {}); } catch (e) {}
    }
    return res;
  } catch (e) {
    return Response.error();
  }
}

/* 웹폰트(jsDelivr · Google Fonts): 한 번 받은 응답을 전용 캐시에 저장, 있으면 바로 주고 뒤에서 갱신 */
async function handleFont(req) {
  const cache = await caches.open(FONT_CACHE);
  let saved = null;
  try { saved = await cache.match(req); } catch (e) {}

  const network = fetch(req).then(function (res) {
    if (res && (res.status === 200 || res.type === 'opaque')) {
      try { cache.put(req, res.clone()).catch(function () {}); } catch (e) {}
    }
    return res;
  });

  if (saved) {
    network.catch(function () {});
    return saved;
  }
  try {
    return await network;
  } catch (e) {
    /* 폰트를 못 받으면 조용히 빈 응답으로 넘겨 시스템 폰트로 폴백시킨다(콘솔 오류 없음) */
    return new Response(null, { status: 204 });
  }
}

/* ---------- fetch ---------- */
self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return; /* GET이 아닌 요청은 가로채지 않는다 */

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  /* 구글 통계(googletagmanager·google-analytics)는 그대로 통과 */
  if (isHostMatch(url.hostname, ANALYTICS_HOSTS)) return;

  if (url.origin === self.location.origin) {
    /* scope 밖(협회 홈페이지 등)은 건드리지 않는다 */
    if (!isInScope(url.pathname)) return;
    /* sw.js 자체는 가로채지 않는다: 브라우저가 항상 서버의 최신 버전을 확인하도록 바로 통과시킨다 */
    if (url.pathname === scopePath() + 'sw.js') return;
    if (isAppShellRequest(req, url)) {
      event.respondWith(handlePage(req));
      return;
    }
    event.respondWith(handleSameOrigin(req));
    return;
  }

  /* 웹폰트 CDN */
  if (isHostMatch(url.hostname, FONT_HOSTS)) {
    event.respondWith(handleFont(req));
    return;
  }

  /* 그 밖의 외부 요청은 가로채지 않는다 */
});
