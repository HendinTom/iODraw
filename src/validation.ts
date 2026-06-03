export const MAX_PAYLOAD_BYTES = 20 * 1024 * 1024; // 20 MB

export function validateToken(incoming: string | undefined, expected: string): boolean {
	throw new Error("not implemented");
}

export function validatePngMagicBytes(buffer: Buffer): boolean {
	throw new Error("not implemented");
}

export function validatePayloadSize(byteLength: number): boolean {
	throw new Error("not implemented");
}
