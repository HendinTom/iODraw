export type RemovalMethod = "imageMagick" | "python" | "none";

export function buildImageMagickArgs(inputPath: string, outputPath: string): string[] {
	throw new Error("not implemented");
}

export function buildPythonOneliner(inputPath: string, outputPath: string): string {
	throw new Error("not implemented");
}
