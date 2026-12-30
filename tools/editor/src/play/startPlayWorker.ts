/** Resolves once a worker answers for the addresses under play/; rejects where no browser lets it. */
export async function startPlayWorker(): Promise<void> {
  if (!("serviceWorker" in navigator)) throw new Error("this browser has no service workers here");
  const registration = await navigator.serviceWorker.register(
    new URL("playWorker.js", import.meta.url),
    { scope: new URL("play/", import.meta.url).pathname },
  );
  const worker = registration.active ?? registration.waiting ?? registration.installing;
  if (worker === null || worker.state === "activated") return;
  await new Promise<void>((resolve) => {
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") resolve();
    });
  });
}
