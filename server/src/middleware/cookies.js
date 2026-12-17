export default function parseCookies(req, res, next) {
  req.cookies = {};
  const header = req.headers.cookie;
  if (!header) return next();

  for (const pair of header.split(";")) {
    const separator = pair.indexOf("=");
    if (separator < 0) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    try {
      req.cookies[name] = decodeURIComponent(value);
    } catch {
      req.cookies[name] = "";
    }
  }
  next();
}
