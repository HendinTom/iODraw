import { buildImageMagickArgs, buildPythonOneliner } from "../src/backgroundRemoval";

describe("buildImageMagickArgs", () => {
	const input = "/tmp/iodraw-in.png";
	const output = "/tmp/iodraw-out.png";

	it("returns an array (suitable for execFile)", () => {
		expect(Array.isArray(buildImageMagickArgs(input, output))).toBe(true);
	});

	it("includes the input path", () => {
		expect(buildImageMagickArgs(input, output)).toContain(input);
	});

	it("includes the output path", () => {
		expect(buildImageMagickArgs(input, output)).toContain(output);
	});

	it("includes the -fuzz threshold", () => {
		const args = buildImageMagickArgs(input, output);
		expect(args).toContain("-fuzz");
		expect(args).toContain("5%");
	});

	it("includes -transparent white", () => {
		const args = buildImageMagickArgs(input, output);
		expect(args).toContain("-transparent");
		expect(args).toContain("white");
	});

	it("places input before output", () => {
		const args = buildImageMagickArgs(input, output);
		expect(args.indexOf(input)).toBeLessThan(args.indexOf(output));
	});
});

describe("buildPythonOneliner", () => {
	const input = "/tmp/iodraw-in.png";
	const output = "/tmp/iodraw-out.png";

	it("returns a string", () => {
		expect(typeof buildPythonOneliner(input, output)).toBe("string");
	});

	it("references PIL or Pillow", () => {
		const script = buildPythonOneliner(input, output);
		expect(script).toMatch(/PIL|Pillow|Image/);
	});

	it("includes the input path", () => {
		expect(buildPythonOneliner(input, output)).toContain(input);
	});

	it("includes the output path", () => {
		expect(buildPythonOneliner(input, output)).toContain(output);
	});

	it("is a single line (safe to pass as python3 -c argument)", () => {
		const script = buildPythonOneliner(input, output);
		expect(script.split("\n").length).toBe(1);
	});
});
