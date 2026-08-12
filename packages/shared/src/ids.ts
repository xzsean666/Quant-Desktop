function getRandomHex(bytesCount: number): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(bytesCount);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let result = '';
  for (let i = 0; i < bytesCount; i++) {
    result += Math.floor(Math.random() * 256).toString(16).padStart(2, '0');
  }
  return result;
}

export function generateId(prefix: string): string {
  const random = getRandomHex(12);
  return `${prefix}_${random}`;
}

export function generateRequestId(): string {
  const timestamp = Date.now().toString(36);
  const random = getRandomHex(6);
  return `req_${timestamp}_${random}`;
}
