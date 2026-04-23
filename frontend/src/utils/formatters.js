export function formatAngle(value) {
  return `${Math.round(value)}°`;
}

export function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function formatLabel(label) {
  return label.replaceAll("_", " ");
}
