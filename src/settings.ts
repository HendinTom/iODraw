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

export function generateToken(): string {
	throw new Error("not implemented");
}
