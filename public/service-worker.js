// Keeps a copy of the site on the phone, so that it opens without signal after a
// first visit. The group's data is kept separately, by Firestore.

const CACHE = 'braket-site';
const PAGE = '/';
/** How long to wait for the latest version before opening the saved one. */
const WAIT_MS = 3000;
/**
 * How long Firebase may take to check who is signed in, which it does before the
 * app can open. By itself it waits 30 seconds on a connection that never answers.
 * Cut short, it keeps the person signed in and checks again later.
 */
const SIGN_IN_CHECK_MS = 8000;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(saveLatest());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (isSignInCheck(request.url)) {
    event.respondWith(fetch(request, { signal: AbortSignal.timeout(SIGN_IN_CHECK_MS) }));
    return;
  }
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    const saving = saveLatest();
    event.waitUntil(saving.catch(() => {}));
    event.respondWith(openPage(request, saving));
  } else {
    event.respondWith(findSaved(request).then((saved) => saved ?? fetch(request)));
  }
});

/** The app asks for the latest version after a long break, in `src/restartAfterBreak.ts`. */
self.addEventListener('message', (event) => {
  const answering = saveLatest().then((files) => event.ports[0].postMessage(files));
  // Without signal there is no answer, and the app stays as it is.
  event.waitUntil(answering.catch(() => {}));
});

/** Not signing in for the first time, which may take as long as it needs. */
function isSignInCheck(url) {
  return url.includes('/accounts:lookup') || url.includes('securetoken.googleapis.com/');
}

/** Every address shows the same page. */
async function openPage(request, saving) {
  const waited = new Promise((resolve) => setTimeout(resolve, WAIT_MS));
  await Promise.race([saving, waited]).catch(() => {});
  return (await findSaved(PAGE)) ?? fetch(request);
}

async function findSaved(request) {
  const cache = await caches.open(CACHE);
  return cache.match(request);
}

/**
 * Saves the latest page, once every file it needs is saved, so that the saved
 * copy always works as a whole. Gives the files of the latest page.
 */
async function saveLatest() {
  const cache = await caches.open(CACHE);
  const response = await fetch(PAGE, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`The page answered ${response.status}`);
  const files = listFiles(await response.clone().text());
  await Promise.all(
    files.map(async (file) => {
      if (!(await cache.match(file))) await cache.add(file);
    }),
  );
  const previous = await cache.match(PAGE);
  // The page before this one may be opening right now, so its files stay too.
  const previousFiles = previous ? listFiles(await previous.text()) : [];
  await cache.put(PAGE, response);
  const needed = new Set([PAGE, ...files, ...previousFiles]);
  for (const request of await cache.keys()) {
    if (!needed.has(new URL(request.url).pathname)) await cache.delete(request);
  }
  return files;
}

/** The site's own files that a page refers to, such as "/_expo/static/js/web/index.js". */
function listFiles(html) {
  const files = [...html.matchAll(/(?:src|href)="(\/[^"/][^"]*)"/g)].map(([, file]) => file);
  return [...new Set(files)];
}
