export const MAX_PAYLOAD_BYTES = 20 * 1024 * 1024; // 20 MB

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/**
 * True only when the incoming token is a non-empty string that exactly matches
 * the expected token. Comparison is case-sensitive. An empty expected token can
 * never match, so a misconfigured/blank server token cannot be bypassed.
 */
export function validateToken(incoming: string | undefined, expected: string): boolean {
	if (!incoming || !expected) return false;
	return incoming === expected;
}

/** True when the buffer begins with the 8-byte PNG signature. */
export function validatePngMagicBytes(buffer: Buffer): boolean {
	if (buffer.length < PNG_MAGIC.length) return false;
	for (let i = 0; i < PNG_MAGIC.length; i++) {
		if (buffer[i] !== PNG_MAGIC[i]) return false;
	}
	return true;
}

/** True when the payload is within the accepted size range (0..20 MB inclusive). */
export function validatePayloadSize(byteLength: number): boolean {
	return byteLength >= 0 && byteLength <= MAX_PAYLOAD_BYTES;
}
