// There is no login. These checks stop other websites open in the operator's browser from using the API.
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);

const hostname = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
};

export function localOnly(req, res, next) {
  const refuse = (status, message) =>
    res.status(status).json({ ok: false, error: { code: 'forbidden', message, details: [] } });

  // A foreign domain that resolves to 127.0.0.1 (DNS rebinding) still sends its own name as Host.
  if (!LOCAL_HOSTS.has(hostname(`http://${req.headers.host}`))) return refuse(403, 'Unknown host.');

  // Browsers say which site a request comes from.
  const { origin } = req.headers;
  if (origin && !LOCAL_HOSTS.has(hostname(origin))) return refuse(403, 'Requests from other sites are not allowed.');

  // A browser cannot send this type to another site without asking first, and we never allow it.
  if (req.method === 'POST' && !req.headers['content-type']?.startsWith('application/json')) {
    return refuse(415, 'POST requests must use content-type application/json.');
  }
  next();
}
