import { Plugin, Notice } from "obsidian";

export default class IODrawPlugin extends Plugin {
	private statusBarItem!: HTMLElement;

	async onload() {
		this.statusBarItem = this.addStatusBarItem();
		this.statusBarItem.setText("iPad: ready");

		this.addCommand({
			id: "draw-on-ipad",
			name: "Draw on iPad",
			callback: () => this.startDrawingSession(),
		});

		this.addRibbonIcon("pencil", "Draw on iPad", () => this.startDrawingSession());

		console.log("iODraw plugin loaded");
	}

	private startDrawingSession() {
		new Notice("iODraw: command fired (template mode)");
		this.statusBarItem.setText("iPad: waiting...");
		setTimeout(() => this.statusBarItem.setText("iPad: ready"), 3000);
	}

	onunload() {
		console.log("iODraw plugin unloaded");
	}
}
