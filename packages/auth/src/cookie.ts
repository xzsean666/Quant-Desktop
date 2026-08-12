export const SESSION_COOKIE_NAME = 'quant_admin_session';

export interface CookieOptions {
  maxAgeSeconds?: number;
  secure?: boolean;
  sameSite?: 'Lax' | 'Strict' | 'None';
  path?: string;
}

export function formatSessionCookie(
  token: string,
  options: CookieOptions = {}
): string {
  const {
    maxAgeSeconds = 86400 * 7,
    secure = process.env.NODE_ENV === 'production',
    sameSite = 'Lax',
    path = '/',
  } = options;

  const parts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    `Path=${path}`,
    `Max-Age=${maxAgeSeconds}`,
    `HttpOnly`,
    `SameSite=${sameSite}`,
  ];

  if (secure) {
    parts.push('Secure');
  }

  return parts.join('; ');
}

export function formatClearSessionCookie(path = '/'): string {
  return `${SESSION_COOKIE_NAME}=; Path=${path}; Max-Age=0; HttpOnly; SameSite=Lax`;
}

export function parseSessionCookie(cookieHeader?: string | null): string | null {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === SESSION_COOKIE_NAME && value) {
      return decodeURIComponent(value);
    }
  }
  return null;
}
