import { DEFAULT_SETTINGS, generateToken } from "../src/settings";

describe("DEFAULT_SETTINGS", () => {
	it("uses port 51748", () => {
		expect(DEFAULT_SETTINGS.port).toBe(51748);
	});

	it("uses 'attachments' as the default attachment folder", () => {
		expect(DEFAULT_SETTINGS.attachmentFolder).toBe("attachments");
	});

	it("has background removal enabled by default", () => {
		expect(DEFAULT_SETTINGS.removeBackground).toBe(true);
	});

	it("defaults to ImageMagick as the removal method", () => {
		expect(DEFAULT_SETTINGS.bgRemovalMethod).toBe("imageMagick");
	});

	it("does not include a token (generated at install time)", () => {
		expect(DEFAULT_SETTINGS).not.toHaveProperty("token");
	});
});

describe("generateToken", () => {
	it("returns a non-empty string", () => {
		expect(typeof generateToken()).toBe("string");
		expect(generateToken().length).toBeGreaterThan(0);
	});

	it("returns a UUID-format string", () => {
		const uuidPattern =
			/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
		expect(generateToken()).toMatch(uuidPattern);
	});

	it("returns a different token on each call", () => {
		expect(generateToken()).not.toBe(generateToken());
	});
});
