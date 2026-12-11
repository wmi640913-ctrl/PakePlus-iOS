/* Only the requested redirect codes are configured here. */
const redirectMap = {
  "12": "https://www.601.sx",
  "08": "https://www.99999.sx",
  "88": "https://www.885.gd",
  "6": "https://www.601.sx",
  "16": "https://www.99999.sx",
  "176": "https://www.885.gd",
  "8890": "https://www.88909.gg",
  "17780": "https://www.88909.gg",
  "678": "https://www.6789.ae",
  "1356": "https://www.6789.ae"
};
const redirectConfig = { enabled: true, delayMs: 0 };

function normalizeResult(value) {
  if (!Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  if (Math.abs(value - rounded) > 1e-12) return null;
  if (rounded === 0) return '00';
  if (rounded === 2) return '02';
  if (rounded === 8) return '08';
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
