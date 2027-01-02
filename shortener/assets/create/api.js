// The page's only way to the server: one request at a time, in the order asked.
export class ApiError extends Error {
  constructor(status, data) {
    super(`Request failed with status ${status}`);
    this.status = status;
    this.data = data;
  }
}

export const isSignedOut = error => error.status === 401;

/**
 * Returns `call(build, apply)`. `build` runs only when its turn comes; returning
 * null skips the request. `apply(data, error)` runs inside the same turn, so the
 * next `build` reads what this answer changed.
 */
export function createApi(fetcher) {
  let tail = Promise.resolve();

  async function send({ method = "GET", path, body }) {
    const response = await fetcher(`/l/api/links${path}`, {
      method,
      // Without a session Access answers this header with 401 instead of a redirect.
      headers: { "X-Requested-With": "XMLHttpRequest", ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body),
      redirect: "manual"
    });
    if (response.type === "opaqueredirect" || response.status === 401) throw new ApiError(401);
    if (response.status === 204) return {};
    if (!response.ok) throw new ApiError(response.status, await response.json().catch(() => null));
    return response.json();
  }

  return function call(build, apply) {
    const run = tail.then(async () => {
      let data = null;
      try {
        const request = build();
        if (request) data = await send(request);
      } catch (error) {
        return apply(null, error);
      }
      return apply(data);
    });
    tail = run.catch(() => {});
    return run;
  };
}
