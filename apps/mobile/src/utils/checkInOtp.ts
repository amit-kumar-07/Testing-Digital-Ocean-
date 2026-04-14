// ════════════════════════════════════════════════════════════
//  Deterministic Check-In OTP — Derived from queue entry ID
//  Both customer and barber sides generate the same 4-digit code
// ════════════════════════════════════════════════════════════

/**
 * Generate a deterministic 4-digit OTP from a queue entry ID.
 * Uses a simple hash to produce a stable numeric code.
 */
export function generateCheckInOtp(queueEntryId: string): string {
  if (!queueEntryId) return '0000';

  let hash = 0;
  for (let i = 0; i < queueEntryId.length; i++) {
    const char = queueEntryId.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0; // Convert to 32-bit integer
  }

  // Ensure positive 4-digit number
  const code = Math.abs(hash % 9000) + 1000;
  return String(code);
}
