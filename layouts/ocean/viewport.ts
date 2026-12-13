// The canvas scrolls with the document and is moved back over the viewport on
// each render. Mobile browsers scroll the page on the compositor between those
// renders, so the canvas extends past both viewport edges to cover the gap.
export const overscan = 128;

// Scene coordinates use the viewport height, measured from its bottom edge.
export function viewHeight(canvasHeight: number) {
  return canvasHeight - 2 * overscan;
}
