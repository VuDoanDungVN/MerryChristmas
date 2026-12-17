// URL encoded in the QR code. A phone cannot open "localhost", so when the
// app is opened via localhost set VITE_PUBLIC_URL (e.g. http://192.168.10.110:3003)
// in .env.local, or open the app through the LAN IP / deployed URL instead.
export function getSubmitUrl(): string {
  if (typeof window === 'undefined') return '/?mode=submit';
  const configured = (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.trim();
  const base = (configured || window.location.origin).replace(/\/+$/, '');
  return `${base}/?mode=submit`;
}
