import { App, PluginSettingTab, Setting } from "obsidian";
import type IODrawPlugin from "../main";
import { BgRemovalMethod, generateToken } from "./settings";

export class IODrawSettingTab extends PluginSettingTab {
	constructor(app: App, private readonly plugin: IODrawPlugin) {
		super(app, plugin);
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		containerEl.createEl("h2", { text: "iODraw settings" });

		new Setting(containerEl)
			.setName("Server port")
			.setDesc("Port the local receiver listens on. The iPad Shortcut must POST here. Restart Obsidian (or toggle the plugin) after changing.")
			.addText((text) =>
				text
					.setPlaceholder("51748")
					.setValue(String(this.plugin.settings.port))
					.onChange(async (value) => {
						const port = Number(value);
						if (Number.isInteger(port) && port > 0 && port < 65536) {
							this.plugin.settings.port = port;
							await this.plugin.saveSettings();
						}
					})
			);

		new Setting(containerEl)
			.setName("Server token")
			.setDesc("Shared secret the iPad Shortcut must send in the x-drawing-token header.")
			.addText((text) => {
				text.setValue(this.plugin.settings.token).setDisabled(true);
				text.inputEl.style.width = "100%";
			})
			.addButton((btn) =>
				btn
					.setButtonText("Regenerate")
					.setWarning()
					.onClick(async () => {
						this.plugin.settings.token = generateToken();
						await this.plugin.saveSettings();
						this.display();
					})
			);

		new Setting(containerEl)
			.setName("Attachment subfolder")
			.setDesc("Folder inside the vault where drawings are saved (created automatically if missing).")
			.addText((text) =>
				text
					.setPlaceholder("attachments")
					.setValue(this.plugin.settings.attachmentFolder)
					.onChange(async (value) => {
						this.plugin.settings.attachmentFolder = value.trim();
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Remove white background")
			.setDesc("Convert the white background of received drawings to transparency.")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.removeBackground).onChange(async (value) => {
					this.plugin.settings.removeBackground = value;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl)
			.setName("Background removal method")
			.setDesc("ImageMagick is tried first and falls back to Python (Pillow) if it is unavailable.")
			.addDropdown((dd) =>
				dd
					.addOption("imageMagick", "ImageMagick (with Python fallback)")
					.addOption("python", "Python (Pillow)")
					.addOption("none", "None")
					.setValue(this.plugin.settings.bgRemovalMethod)
					.onChange(async (value) => {
						this.plugin.settings.bgRemovalMethod = value as BgRemovalMethod;
						await this.plugin.saveSettings();
					})
			);
	}
}
