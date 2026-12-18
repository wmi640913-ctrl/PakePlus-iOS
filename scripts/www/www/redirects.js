/* Only the requested redirect codes are configured here. */
const redirectMap = {
  "8": "https://mgmjsq.co",
  "16": "https://mgmjsq.co",
  "4": "https://美高梅计算器.co",
  "2": "https://美高梅计算器.co",
  "15": "https://yhjsq.co",
  "30": "https://yhjsq.co"
};
const redirectConfig = { enabled: true, delayMs: 0 };

function normalizeResult(value) {
  if (!Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  if (Math.abs(value - rounded) > 1e-12) return null;
  if (rounded === 0) return '00';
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
