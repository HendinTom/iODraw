/** Builds the canonical filename for a received drawing. */
export function generateDrawingFilename(timestamp: number): string {
	return `drawing-${timestamp}.png`;
}

/** Wraps a filename in Obsidian's wikilink embed syntax. */
export function buildEmbedMarkdown(filename: string): string {
	return `![[${filename}]]`;
}
