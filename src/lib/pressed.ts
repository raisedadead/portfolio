/** Finds the element that an event started in, so that one listener on the document serves every page. */
export function originIn(event: Event, selector: string): HTMLElement | undefined {
  const path = event.composedPath();
  return [...document.querySelectorAll<HTMLElement>(selector)].find((element) => path.includes(element));
}
