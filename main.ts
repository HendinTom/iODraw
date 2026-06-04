import { MarkdownView, Notice, Plugin } from "obsidian";
import * as os from "os";
import * as path from "path";
import * as fs from "fs";
import { DEFAULT_SETTINGS, IODrawSettings, generateToken } from "./src/settings";
import { generateDrawingFilename, buildEmbedMarkdown } from "./src/session";
import { removeWhiteBackground } from "./src/backgroundRemoval";
import { DrawingServer } from "./src/server";
import { IODrawSettingTab } from "./src/settingsTab";

type StatusState = "ready" | "waiting" | "embedded";

export default class IODrawPlugin extends Plugin {
	settings!: IODrawSettings;
	private statusBarItem!: HTMLElement;
	private server!: DrawingServer;
	private pendingFilename: string | null = null;

	async onload() {
		await this.loadSettings();

		this.statusBarItem = this.addStatusBarItem();
		this.setStatus("ready");

		this.addCommand({
			id: "draw-on-ipad",
			name: "Draw on iPad",
			callback: () => this.startDrawingSession(),
		});
		this.addRibbonIcon("pencil", "Draw on iPad", () => this.startDrawingSession());
		this.addSettingTab(new IODrawSettingTab(this.app, this));

		this.server = new DrawingServer({
			getToken: () => this.settings.token,
			onDrawing: (png) => this.handleDrawing(png),
			onError: (err) => console.error("iODraw server error", err),
		});

		try {
			await this.server.start(this.settings.port);
			console.log(`iODraw listening on 0.0.0.0:${this.settings.port}`);
		} catch (err) {
			new Notice(`iODraw: failed to start server on port ${this.settings.port}. Is it in use?`);
			console.error("iODraw failed to start server", err);
		}
	}

	async onunload() {
		if (this.server) await this.server.stop();
	}

	async loadSettings() {
		const data = await this.loadData();
		this.settings = Object.assign({}, DEFAULT_SETTINGS, { token: generateToken() }, data);
		if (!this.settings.token) this.settings.token = generateToken();
		await this.saveSettings();
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	private setStatus(state: StatusState): void {
		const text =
			state === "ready"
				? "iPad: ready"
				: state === "waiting"
				? "iPad: waiting..."
				: "iPad: embedded";
		this.statusBarItem.setText(text);
	}

	/** Inserts the placeholder embed at the cursor and arms the receiver for the next drawing. */
	private startDrawingSession(): void {
		const filename = generateDrawingFilename(Date.now());
		this.pendingFilename = filename;

		const view = this.app.workspace.getActiveViewOfType(MarkdownView);
		if (view) {
			view.editor.replaceSelection(buildEmbedMarkdown(filename) + "\n");
		} else {
			new Notice("iODraw: no active note — the drawing will be saved but not embedded.");
		}

		this.setStatus("waiting");
		new Notice("iODraw: waiting for your iPad drawing...");
	}

	/** Saves a received PNG into the vault, optionally removing its white background first. */
	private async handleDrawing(png: Buffer): Promise<void> {
		const filename = this.pendingFilename ?? generateDrawingFilename(Date.now());
		const folder = this.settings.attachmentFolder.replace(/\/+$/, "");
		await this.ensureFolder(folder);
		const relativePath = folder ? `${folder}/${filename}` : filename;

		let finalBuffer = png;
		if (this.settings.removeBackground && this.settings.bgRemovalMethod !== "none") {
			const stamp = Date.now();
			const tmpIn = path.join(os.tmpdir(), `iodraw-in-${stamp}.png`);
			const tmpOut = path.join(os.tmpdir(), `iodraw-out-${stamp}.png`);
			try {
				await fs.promises.writeFile(tmpIn, png);
				const result = await removeWhiteBackground(tmpIn, tmpOut, this.settings.bgRemovalMethod);
				if (result.removed) {
					finalBuffer = await fs.promises.readFile(tmpOut);
				} else {
					new Notice("iODraw: background removal skipped (ImageMagick/Python not found).");
				}
			} finally {
				fs.promises.unlink(tmpIn).catch(() => {});
				fs.promises.unlink(tmpOut).catch(() => {});
			}
		}

		await this.app.vault.adapter.writeBinary(relativePath, toArrayBuffer(finalBuffer));

		this.pendingFilename = null;
		this.setStatus("embedded");
		new Notice(`iODraw: embedded ${filename}`);
		window.setTimeout(() => this.setStatus("ready"), 3000);
	}

	private async ensureFolder(folder: string): Promise<void> {
		if (!folder) return;
		const adapter = this.app.vault.adapter;
		if (!(await adapter.exists(folder))) {
			await adapter.mkdir(folder);
		}
	}
}

/** Copies a Node Buffer into a standalone ArrayBuffer for the Obsidian Vault API. */
function toArrayBuffer(buffer: Buffer): ArrayBuffer {
	const ab = new ArrayBuffer(buffer.byteLength);
	new Uint8Array(ab).set(buffer);
	return ab;
}
