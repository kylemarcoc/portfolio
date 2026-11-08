import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function verifyToken(token: string, saved: string) {
  const savedHash = Buffer.from(saved, 'hex');
  const submittedHash = Buffer.from(hashToken(token), 'hex');
  return savedHash.length === submittedHash.length && timingSafeEqual(savedHash, submittedHash);
}
