/* Only the requested redirect codes are configured here. */
const redirectMap = {
  "0": "https://leyou1jjq.leyou1jjq.com",
  "1": "https://leyou2jsq.leyou2jsq.com",
  "2": "https://mgm3jsq.mgm3jsq.com",
  "4": "https://mgm3jsq.mgm3jsq.com",
  "5": "https://leyou1jjq.leyou1jjq.com",
  "6": "https://kaiyuanjsq.kaiyuanjsq.com",
  "8": "https://mgm1jsq.mgm1jsq.com",
  "9": "https://leyou2jsq.leyou2jsq.com",
  "15": "https://amyhjsq.amyhjsq.com",
  "16": "https://mgm1jsq.mgm1jsq.com",
  "18": "https://kaiyuanjsq.kaiyuanjsq.com",
  "30": "https://amyhjsq.amyhjsq.com",
  "36": "https://kaiyuanjsq.kaiyuanjsq.com"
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
