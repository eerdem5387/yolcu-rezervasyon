import crypto from 'crypto';

/** URL-safe raw token (e-postada tek sefer gösterilir). DB'de saklanmaz. */
export function generateDriverInviteToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
  return { raw, hash };
}

export function hashInviteToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim(), 'utf8').digest('hex');
}
