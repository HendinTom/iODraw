import { generateDrawingFilename, buildEmbedMarkdown } from "../src/session";

describe("generateDrawingFilename", () => {
	it("returns a string ending in .png", () => {
		expect(generateDrawingFilename(Date.now())).toMatch(/\.png$/);
	});

	it("includes the provided timestamp in the filename", () => {
		const ts = 1700000000000;
		expect(generateDrawingFilename(ts)).toContain(String(ts));
	});

	it("follows the pattern drawing-{timestamp}.png", () => {
		const ts = 1700000000000;
		expect(generateDrawingFilename(ts)).toBe(`drawing-${ts}.png`);
	});

	it("produces different filenames for different timestamps", () => {
		expect(generateDrawingFilename(1000)).not.toBe(generateDrawingFilename(2000));
	});
});

describe("buildEmbedMarkdown", () => {
	it("wraps the filename in Obsidian embed syntax", () => {
		expect(buildEmbedMarkdown("drawing-123.png")).toBe("![[drawing-123.png]]");
	});

	it("does not add extra whitespace", () => {
		const result = buildEmbedMarkdown("test.png");
		expect(result).toBe("![[test.png]]");
	});

	it("preserves the exact filename including extension", () => {
		const filename = "drawing-1700000000000.png";
		expect(buildEmbedMarkdown(filename)).toContain(filename);
	});
});
