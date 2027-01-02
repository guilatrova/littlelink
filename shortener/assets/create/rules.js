// Rules shared by the Worker and the page.
export const DOMAIN = "guilatrova.com/l/";
export const HOUR = 36e5;
export const RESERVED = ["create", "api"];
export const NAME_PATTERN = /^[a-z0-9_-]{1,512}$/i;

export const isActive = (link, now = Date.now()) => link.expiresAt === null || link.expiresAt > now;
export const isReserved = name => RESERVED.includes(name.toLowerCase());
export const validHours = hours => Number(hours) > 0 && Number(hours) < 1e6;

/** When a link with this expiry (`{hours}` or `{expiresAt}`, as the API takes it) ends. */
export const expiresAtOf = (expiry, now = Date.now()) => "expiresAt" in expiry ? expiry.expiresAt
  : expiry.hours === null ? null : now + Math.ceil(expiry.hours * HOUR);

/** The fields of a link, without what only the page knows about it. */
export const linkFields = ({ name, url, createdAt, expiresAt }) => ({ name, url, createdAt, expiresAt });

/** Whether a search finds the link, by name or destination. `query` is lower case. */
export const matches = (link, query) => link.name.includes(query) || link.url.toLowerCase().includes(query);

/** The destination as an http(s) address, or null. A missing scheme means https. */
export function parseUrl(text) {
  let s = text.trim();
  if (!s || /\s/.test(s)) return null;
  if (!/^https?:\/\//i.test(s)) {
    if (/^[a-z][a-z0-9+.-]*:(\/\/|[^0-9])/i.test(s)) return null;
    s = "https://" + s;
  }
  try {
    const url = new URL(s);
    return /\.[a-z0-9-]{2,}$/i.test(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}
