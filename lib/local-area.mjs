// IBGE municipal boundary 2902807, intermediate resolution (December 2026).
export function classifyLocation({ latitude, longitude, accuracy }, rings) {
  const metersPerDegree = 111320;
  const xScale = metersPerDegree * Math.cos(latitude * Math.PI / 180);
  let inside = false;
  let nearest = Infinity;
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const [a, b] = [ring[i - 1], ring[i]];
      const x = (a[0] - longitude) * xScale;
      const y = (a[1] - latitude) * metersPerDegree;
      const dx = (b[0] - a[0]) * xScale;
      const dy = (b[1] - a[1]) * metersPerDegree;
      const lengthSquared = dx * dx + dy * dy;
      if (!lengthSquared) continue;
      const t = Math.min(1, Math.max(0, -(x * dx + y * dy) / lengthSquared));
      nearest = Math.min(nearest, Math.hypot(x + t * dx, y + t * dy));
      if ((a[1] > latitude) !== (b[1] > latitude) && x - y * dx / dy > 0) inside = !inside;
    }
  }
  if (nearest <= accuracy + 250) return "uncertain";
  return inside ? "inside" : "outside";
}
