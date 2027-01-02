const blocked =
  'Use a public URL. Localhost and private or local IP addresses cannot be monitored.';

function localIPv4(a: number, b: number) {
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

export function validateEndpoint(value: string) {
  const raw = value.trim();
  if (!/^https?:\/\//i.test(raw) || !URL.canParse(raw))
    return 'Enter a valid HTTP or HTTPS URL.';
  // URL canonicalizes alternate IPv4 spellings and compresses IPv6 addresses.
  const host = new URL(raw).hostname.replace(/\.+$/, '');
  if (!host) return 'Enter a valid HTTP or HTTPS URL.';
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local')
  )
    return blocked;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const [a, b] = host.split('.').map(Number);
    if (localIPv4(a, b)) return blocked;
  }
  if (host.startsWith('[')) {
    const ip = host.slice(1, -1);
    if (ip === '::' || ip === '::1' || /^(?:f[cd]..|fe[89ab].):/.test(ip))
      return blocked;
    const mapped = ip.match(/^::(?:ffff:)?([\da-f]+):[\da-f]+$/);
    if (mapped) {
      const high = parseInt(mapped[1], 16);
      if (localIPv4(high >> 8, high & 255)) return blocked;
    }
  }
  return true;
}
