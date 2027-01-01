/** Pressione reale quando disponibile. Con il mouse il centro è leggero e il bordo forte. */
export function pointerStrikeLevel(event: PointerEvent, element: Element) {
  if (event.pointerType !== "mouse" && event.pressure > 0 && event.pressure !== 0.5) {
    return 0.22 + 0.78 * event.pressure;
  }
  const rect = element.getBoundingClientRect();
  const x = 2 * (event.clientX - rect.left) / Math.max(1, rect.width) - 1;
  const y = 2 * (event.clientY - rect.top) / Math.max(1, rect.height) - 1;
  return 0.22 + 0.78 * Math.min(1, Math.hypot(x, y));
}
