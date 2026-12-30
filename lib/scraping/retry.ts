import "server-only";

const RETRY_DELAY_MS = 2_000;
const MAX_ATTEMPTS = 2;

export type HttpResult = {
  status: number;
  headers: Headers;
  body: ArrayBuffer;
};

export function isRetryableStatus(status: number) {
  return status === 408 || status === 429 || status >= 500;
}

/**
 * One GET, repeated once on a network error, a timeout or a retryable status.
 * Throws the network error when both attempts fail.
 */
export async function getWithRetry(
  url: string,
  {
    headers,
    timeoutMs,
    isRetryable = isRetryableStatus,
  }: {
    headers: Record<string, string>;
    timeoutMs: number;
    isRetryable?: (status: number) => boolean;
  },
): Promise<HttpResult> {
  for (let attempt = 1; ; attempt += 1) {
    const isLastAttempt = attempt === MAX_ATTEMPTS;

    try {
      const response = await fetch(url, {
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!isRetryable(response.status) || isLastAttempt) {
        return {
          status: response.status,
          headers: response.headers,
          body: await response.arrayBuffer(),
        };
      }
      // Frees the connection before the next attempt.
      await response.body?.cancel();
    } catch (error) {
      if (isLastAttempt) throw error;
    }

    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  }
}
