/**
 * Generates a unique thread ID for CopilotKit chat.
 * Uses crypto.randomUUID when available, otherwise a fallback for SSR/older envs.
 */
export function createThreadId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `thread-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
