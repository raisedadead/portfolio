/** Cloudflare can resize a picture here. A local site and a preview get the full picture. */
const LIVE_HOST = 'mrugesh.dev';
const WIDTHS = [720, 900, 1080, 1400];

/**
 * The smaller sizes of a cover. Cloudflare makes and keeps them, and sends the original when a resize fails:
 * https://developers.cloudflare.com/images/transform-images/
 */
export function coverSrcset(url: string, width: number | undefined, hostname: string): string | undefined {
  if (hostname !== LIVE_HOST || !url.startsWith('/') || !width) {
    return undefined;
  }
  return [...WIDTHS.filter((size) => size < width), width]
    .map((size) => `/cdn-cgi/image/width=${size},quality=80,format=auto,onerror=redirect${url} ${size}w`)
    .join(', ');
}
