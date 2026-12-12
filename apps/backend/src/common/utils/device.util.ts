import * as crypto from 'crypto';

export function parseDeviceSessionMetadata(userAgent = '', explicitDeviceId = '') {
  const clean = userAgent || 'Web Browser';
  let browser = 'Browser';
  if (clean.includes('Edg/')) browser = 'Microsoft Edge';
  else if (clean.includes('Chrome/') && !clean.includes('Edg/')) browser = 'Google Chrome';
  else if (clean.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (clean.includes('Safari/') && !clean.includes('Chrome/')) browser = 'Apple Safari';

  let os = 'Desktop';
  if (clean.includes('Windows')) os = 'Windows';
  else if (clean.includes('Mac OS X') || clean.includes('Macintosh')) os = 'macOS';
  else if (clean.includes('Android')) os = 'Android';
  else if (clean.includes('iPhone') || clean.includes('iPad')) os = 'iOS';
  else if (clean.includes('Linux')) os = 'Linux';

  const id =
    (explicitDeviceId || '').trim() ||
    `ua-${crypto.createHash('sha256').update(clean).digest('hex').slice(0, 12)}`;

  return {
    id,
    browser,
    os,
    device_label: `${browser} on ${os}`,
  };
}
