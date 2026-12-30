import { PLAY_CACHE } from "./PLAY_CACHE.ts";

/** What TypeScript's DOM types leave out of a service worker. */
interface WorkerEvent extends Event {
  waitUntil(work: Promise<unknown>): void;
}
interface AskedEvent extends WorkerEvent {
  readonly request: Request;
  respondWith(answer: Promise<Response>): void;
}
interface ServiceWorkerScope {
  readonly registration: ServiceWorkerRegistration;
  readonly clients: { claim(): Promise<void> };
  skipWaiting(): Promise<void>;
  addEventListener(name: "install" | "activate", hear: (event: WorkerEvent) => void): void;
  addEventListener(name: "fetch", hear: (event: AskedEvent) => void): void;
}

const NOT_FOUND = 404;

// This script runs as a service worker only, whose global scope the DOM types do not know.
const scope = globalThis as unknown as ServiceWorkerScope;

const getAnswer = async (request: Request): Promise<Response> => {
  const found = await caches.match(request.url, { cacheName: PLAY_CACHE, ignoreSearch: true });
  return found ?? new Response(null, { status: NOT_FOUND });
};

scope.addEventListener("install", (event) => {
  event.waitUntil(scope.skipWaiting());
});
scope.addEventListener("activate", (event) => {
  event.waitUntil(scope.clients.claim());
});
// Answers for the games as they are written in the editor; the libraries they load are real files.
scope.addEventListener("fetch", (event) => {
  if (!event.request.url.startsWith(scope.registration.scope)) return;
  event.respondWith(getAnswer(event.request));
});
