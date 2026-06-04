import { randomUUID } from "crypto";

export type BgRemovalMethod = "imageMagick" | "python" | "none";

export interface IODrawSettings {
	port: number;
	token: string;
	attachmentFolder: string;
	removeBackground: boolean;
	bgRemovalMethod: BgRemovalMethod;
}

export const DEFAULT_SETTINGS: Omit<IODrawSettings, "token"> = {
	port: 51748,
	attachmentFolder: "attachments",
	removeBackground: true,
	bgRemovalMethod: "imageMagick",
};

/** Generates a fresh UUID to use as the shared server token. */
export function generateToken(): string {
	return randomUUID();
}
