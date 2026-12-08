import theme from "./theme.css";

export function page(title, content) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title}</title><style>${theme}</style></head>
<body><main>${content}</main></body></html>`;
}
