import {
	validateToken,
	validatePngMagicBytes,
	validatePayloadSize,
	MAX_PAYLOAD_BYTES,
} from "../src/validation";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe("validateToken", () => {
	it("returns true when incoming matches expected", () => {
		expect(validateToken("abc-123", "abc-123")).toBe(true);
	});

	it("returns false when incoming does not match expected", () => {
		expect(validateToken("wrong-token", "abc-123")).toBe(false);
	});

	it("returns false when incoming is undefined", () => {
		expect(validateToken(undefined, "abc-123")).toBe(false);
	});

	it("returns false when incoming is an empty string", () => {
		expect(validateToken("", "abc-123")).toBe(false);
	});

	it("is case-sensitive", () => {
		expect(validateToken("ABC-123", "abc-123")).toBe(false);
	});
});

describe("validatePngMagicBytes", () => {
	it("returns true for a buffer starting with valid PNG magic bytes", () => {
		const buf = Buffer.concat([PNG_MAGIC, Buffer.alloc(100)]);
		expect(validatePngMagicBytes(buf)).toBe(true);
	});

	it("returns false for a JPEG buffer", () => {
		const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
		expect(validatePngMagicBytes(jpeg)).toBe(false);
	});

	it("returns false for an all-zero buffer", () => {
		expect(validatePngMagicBytes(Buffer.alloc(16))).toBe(false);
	});

	it("returns false for an empty buffer", () => {
		expect(validatePngMagicBytes(Buffer.alloc(0))).toBe(false);
	});

	it("returns false for a buffer shorter than 8 bytes", () => {
		// Even if the first bytes match, a 4-byte buffer can't contain all 8 magic bytes
		expect(validatePngMagicBytes(PNG_MAGIC.slice(0, 4))).toBe(false);
	});

	it("returns false when magic bytes are correct but in wrong order", () => {
		const scrambled = Buffer.from([0x50, 0x89, 0x47, 0x4e, 0x0d, 0x0a, 0x1a, 0x0a]);
		expect(validatePngMagicBytes(scrambled)).toBe(false);
	});
});

describe("validatePayloadSize", () => {
	it("returns true for an empty payload", () => {
		expect(validatePayloadSize(0)).toBe(true);
	});

	it("returns true for a typical drawing size (~1 MB)", () => {
		expect(validatePayloadSize(1 * 1024 * 1024)).toBe(true);
	});

	it("returns true for exactly 20 MB", () => {
		expect(validatePayloadSize(MAX_PAYLOAD_BYTES)).toBe(true);
	});

	it("returns false for 20 MB + 1 byte", () => {
		expect(validatePayloadSize(MAX_PAYLOAD_BYTES + 1)).toBe(false);
	});

	it("returns false for a very large payload", () => {
		expect(validatePayloadSize(100 * 1024 * 1024)).toBe(false);
	});
});
