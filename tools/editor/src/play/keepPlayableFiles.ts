import { PLAY_CACHE } from "./PLAY_CACHE.ts";
import type { PlayableFile } from "./getPlayableFiles.ts";

/** Puts a game's files where the worker of play/ finds them, at their paths under `play`. */
export async function keepPlayableFiles(
  files: readonly PlayableFile[],
  play: string,
): Promise<void> {
  const cache = await caches.open(PLAY_CACHE);
  await Promise.all(
    files.map(({ path, type, text }) =>
      cache.put(
        new URL(path, play),
        // The browser must ask again after every change.
        new Response(text, { headers: { "content-type": type, "cache-control": "no-store" } }),
      ),
    ),
  );
}
