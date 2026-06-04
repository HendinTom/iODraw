import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export type RemovalMethod = "imageMagick" | "python" | "none";

export interface RemovalResult {
	removed: boolean;
	via?: "imageMagick" | "python";
}

/** Args for `convert <in> -fuzz 5% -transparent white <out>` (passed to execFile, not a shell). */
export function buildImageMagickArgs(inputPath: string, outputPath: string): string[] {
	return [inputPath, "-fuzz", "5%", "-transparent", "white", outputPath];
}

/** A single-line Python/Pillow script (safe to pass as the `python3 -c` argument). */
export function buildPythonOneliner(inputPath: string, outputPath: string): string {
	return (
		`from PIL import Image; ` +
		`img = Image.open(${quote(inputPath)}).convert("RGBA"); ` +
		`pixels = [(r, g, b, 0) if r > 240 and g > 240 and b > 240 else (r, g, b, a) for (r, g, b, a) in img.getdata()]; ` +
		`img.putdata(pixels); ` +
		`img.save(${quote(outputPath)})`
	);
}

function quote(value: string): string {
	// JSON string literals are also valid Python string literals.
	return JSON.stringify(value);
}

/**
 * Attempts to make the white background transparent. Honours the user's preferred
 * method: ImageMagick is tried first and falls back to Python if it is missing or
 * fails. Returns { removed: false } when nothing succeeded so the caller can save
 * the original image untouched.
 */
export async function removeWhiteBackground(
	inputPath: string,
	outputPath: string,
	preferred: RemovalMethod
): Promise<RemovalResult> {
	if (preferred === "none") return { removed: false };

	if (preferred === "imageMagick") {
		try {
			await execFileAsync("convert", buildImageMagickArgs(inputPath, outputPath));
			return { removed: true, via: "imageMagick" };
		} catch {
			// ImageMagick missing or failed — fall through to Python.
		}
	}

	try {
		await execFileAsync("python3", ["-c", buildPythonOneliner(inputPath, outputPath)]);
		return { removed: true, via: "python" };
	} catch {
		return { removed: false };
	}
}
