/* Only the requested redirect codes are configured here. */
const redirectMap = {
  "6": "https://yljsq.yljsq.org",
  "12": "https://yljsq.yljsq.org",
  "8": "https://mgmjsq.mgmjsq.org",
  "16": "https://mgmjsq.mgmjsq.org",
  "88": "https://xpjjsq.xpjjsq.org",
  "176": "https://xpjjsq.xpjjsq.org",
  "8890": "https://yhjsq.yhjsq.org",
  "17780": "https://yhjsq.yhjsq.org",
  "8776": "https://yhjsq.yhjsq.org",
  "17552": "https://yhjsq.yhjsq.org",
  "678": "https://wnsjsq.wnsjsq.org",
  "1356": "https://wnsjsq.wnsjsq.org"
};
const redirectConfig = { enabled: true, delayMs: 0 };

function normalizeResult(value) {
  if (!Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  if (Math.abs(value - rounded) > 1e-12) return null;
  return String(rounded);
}

function handleCalculatedResult(value) {
  if (!redirectConfig.enabled) return;
  const code = normalizeResult(value);
  if (!code) return;
  const destination = redirectMap[code];
  if (!destination) return;
  if (redirectConfig.delayMs <= 0) {
    window.location.href = destination;
  } else {
    window.setTimeout(() => { window.location.href = destination; }, redirectConfig.delayMs);
  }
}
