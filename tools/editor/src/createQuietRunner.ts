/**
 * Runs `action` once nothing has asked for it for `quietMs`, and never twice at once: what is
 * asked for while it runs starts one more run after it.
 */
export function createQuietRunner(action: () => Promise<void>, quietMs: number): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isRunning = false;
  /** How often it was asked for so far: a run that ends with more than it began with is behind. */
  let askedCount = 0;

  const wait = (): void => {
    clearTimeout(timer);
    timer = setTimeout(() => void run(), quietMs);
  };
  const run = async (): Promise<void> => {
    const count = askedCount;
    isRunning = true;
    try {
      await action();
    } finally {
      isRunning = false;
      if (askedCount !== count) wait();
    }
  };
  return () => {
    askedCount += 1;
    if (!isRunning) wait();
  };
}
