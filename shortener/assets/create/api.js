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
 * Returns `call(build)`. `build` runs only when its turn comes, so it reads what
 * the server answered before; returning null skips the request.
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

  return function call(build) {
    const run = tail.then(() => {
      const request = build();
      return request ? send(request) : null;
    });
    tail = run.catch(() => {});
    return run;
  };
}
