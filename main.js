var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => IODrawPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian2 = require("obsidian");
var os = __toESM(require("os"));
var path = __toESM(require("path"));
var fs = __toESM(require("fs"));

// src/settings.ts
var import_crypto = require("crypto");
var DEFAULT_SETTINGS = {
  port: 51748,
  attachmentFolder: "attachments",
  removeBackground: true,
  bgRemovalMethod: "imageMagick"
};
function generateToken() {
  return (0, import_crypto.randomUUID)();
}

// src/session.ts
function generateDrawingFilename(timestamp) {
  return `drawing-${timestamp}.png`;
}
function buildEmbedMarkdown(filename) {
  return `![[${filename}]]`;
}

// src/backgroundRemoval.ts
var import_child_process = require("child_process");
var import_util = require("util");
var execFileAsync = (0, import_util.promisify)(import_child_process.execFile);
function buildImageMagickArgs(inputPath, outputPath) {
  return [inputPath, "-fuzz", "5%", "-transparent", "white", outputPath];
}
function buildPythonOneliner(inputPath, outputPath) {
  return `from PIL import Image; img = Image.open(${quote(inputPath)}).convert("RGBA"); pixels = [(r, g, b, 0) if r > 240 and g > 240 and b > 240 else (r, g, b, a) for (r, g, b, a) in img.getdata()]; img.putdata(pixels); img.save(${quote(outputPath)})`;
}
function quote(value) {
  return JSON.stringify(value);
}
async function removeWhiteBackground(inputPath, outputPath, preferred) {
  if (preferred === "none")
    return { removed: false };
  if (preferred === "imageMagick") {
    try {
      await execFileAsync("convert", buildImageMagickArgs(inputPath, outputPath));
      return { removed: true, via: "imageMagick" };
    } catch (e) {
    }
  }
  try {
    await execFileAsync("python3", ["-c", buildPythonOneliner(inputPath, outputPath)]);
    return { removed: true, via: "python" };
  } catch (e) {
    return { removed: false };
  }
}

// src/server.ts
var http = __toESM(require("http"));

// src/validation.ts
var MAX_PAYLOAD_BYTES = 20 * 1024 * 1024;
var PNG_MAGIC = [137, 80, 78, 71, 13, 10, 26, 10];
function validateToken(incoming, expected) {
  if (!incoming || !expected)
    return false;
  return incoming === expected;
}
function validatePngMagicBytes(buffer) {
  if (buffer.length < PNG_MAGIC.length)
    return false;
  for (let i = 0; i < PNG_MAGIC.length; i++) {
    if (buffer[i] !== PNG_MAGIC[i])
      return false;
  }
  return true;
}
function validatePayloadSize(byteLength) {
  return byteLength >= 0 && byteLength <= MAX_PAYLOAD_BYTES;
}

// src/server.ts
var DrawingServer = class {
  constructor(options) {
    this.options = options;
    this.server = null;
  }
  start(port) {
    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => this.handle(req, res));
      server.once("error", reject);
      server.listen(port, "0.0.0.0", () => {
        server.off("error", reject);
        resolve();
      });
      this.server = server;
    });
  }
  stop() {
    return new Promise((resolve) => {
      if (!this.server)
        return resolve();
      this.server.close(() => resolve());
      this.server = null;
    });
  }
  handle(req, res) {
    if (req.method !== "POST" || req.url !== "/drawing") {
      res.writeHead(404).end();
      return;
    }
    const header = req.headers["x-drawing-token"];
    const token = Array.isArray(header) ? header[0] : header;
    if (!validateToken(token, this.options.getToken())) {
      res.writeHead(403).end();
      return;
    }
    const chunks = [];
    let size = 0;
    let aborted = false;
    req.on("data", (chunk) => {
      if (aborted)
        return;
      size += chunk.length;
      if (!validatePayloadSize(size)) {
        aborted = true;
        res.writeHead(413).end();
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", async () => {
      var _a, _b;
      if (aborted)
        return;
      const body = Buffer.concat(chunks);
      if (!validatePngMagicBytes(body)) {
        res.writeHead(400).end();
        return;
      }
      try {
        await this.options.onDrawing(body);
        res.writeHead(200, { "Content-Type": "application/json" }).end(
          JSON.stringify({ ok: true })
        );
      } catch (err) {
        (_b = (_a = this.options).onError) == null ? void 0 : _b.call(_a, err);
        res.writeHead(500).end();
      }
    });
  }
};

// src/settingsTab.ts
var import_obsidian = require("obsidian");
var IODrawSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "iODraw settings" });
    new import_obsidian.Setting(containerEl).setName("Server port").setDesc("Port the local receiver listens on. The iPad Shortcut must POST here. Restart Obsidian (or toggle the plugin) after changing.").addText(
      (text) => text.setPlaceholder("51748").setValue(String(this.plugin.settings.port)).onChange(async (value) => {
        const port = Number(value);
        if (Number.isInteger(port) && port > 0 && port < 65536) {
          this.plugin.settings.port = port;
          await this.plugin.saveSettings();
        }
      })
    );
    new import_obsidian.Setting(containerEl).setName("Server token").setDesc("Shared secret the iPad Shortcut must send in the x-drawing-token header.").addText((text) => {
      text.setValue(this.plugin.settings.token).setDisabled(true);
      text.inputEl.style.width = "100%";
    }).addButton(
      (btn) => btn.setButtonText("Regenerate").setWarning().onClick(async () => {
        this.plugin.settings.token = generateToken();
        await this.plugin.saveSettings();
        this.display();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Attachment subfolder").setDesc("Folder inside the vault where drawings are saved (created automatically if missing).").addText(
      (text) => text.setPlaceholder("attachments").setValue(this.plugin.settings.attachmentFolder).onChange(async (value) => {
        this.plugin.settings.attachmentFolder = value.trim();
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Remove white background").setDesc("Convert the white background of received drawings to transparency.").addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.removeBackground).onChange(async (value) => {
        this.plugin.settings.removeBackground = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName("Background removal method").setDesc("ImageMagick is tried first and falls back to Python (Pillow) if it is unavailable.").addDropdown(
      (dd) => dd.addOption("imageMagick", "ImageMagick (with Python fallback)").addOption("python", "Python (Pillow)").addOption("none", "None").setValue(this.plugin.settings.bgRemovalMethod).onChange(async (value) => {
        this.plugin.settings.bgRemovalMethod = value;
        await this.plugin.saveSettings();
      })
    );
  }
};

// main.ts
var IODrawPlugin = class extends import_obsidian2.Plugin {
  constructor() {
    super(...arguments);
    this.pendingFilename = null;
  }
  async onload() {
    await this.loadSettings();
    this.statusBarItem = this.addStatusBarItem();
    this.setStatus("ready");
    this.addCommand({
      id: "draw-on-ipad",
      name: "Draw on iPad",
      callback: () => this.startDrawingSession()
    });
    this.addRibbonIcon("pencil", "Draw on iPad", () => this.startDrawingSession());
    this.addSettingTab(new IODrawSettingTab(this.app, this));
    this.server = new DrawingServer({
      getToken: () => this.settings.token,
      onDrawing: (png) => this.handleDrawing(png),
      onError: (err) => console.error("iODraw server error", err)
    });
    try {
      await this.server.start(this.settings.port);
      console.log(`iODraw listening on 0.0.0.0:${this.settings.port}`);
    } catch (err) {
      new import_obsidian2.Notice(`iODraw: failed to start server on port ${this.settings.port}. Is it in use?`);
      console.error("iODraw failed to start server", err);
    }
  }
  async onunload() {
    if (this.server)
      await this.server.stop();
  }
  async loadSettings() {
    const data = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, { token: generateToken() }, data);
    if (!this.settings.token)
      this.settings.token = generateToken();
    await this.saveSettings();
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  setStatus(state) {
    const text = state === "ready" ? "iPad: ready" : state === "waiting" ? "iPad: waiting..." : "iPad: embedded";
    this.statusBarItem.setText(text);
  }
  /** Inserts the placeholder embed at the cursor and arms the receiver for the next drawing. */
  startDrawingSession() {
    const filename = generateDrawingFilename(Date.now());
    this.pendingFilename = filename;
    const view = this.app.workspace.getActiveViewOfType(import_obsidian2.MarkdownView);
    if (view) {
      view.editor.replaceSelection(buildEmbedMarkdown(filename) + "\n");
    } else {
      new import_obsidian2.Notice("iODraw: no active note \u2014 the drawing will be saved but not embedded.");
    }
    this.setStatus("waiting");
    new import_obsidian2.Notice("iODraw: waiting for your iPad drawing...");
  }
  /** Saves a received PNG into the vault, optionally removing its white background first. */
  async handleDrawing(png) {
    var _a;
    const filename = (_a = this.pendingFilename) != null ? _a : generateDrawingFilename(Date.now());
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
          new import_obsidian2.Notice("iODraw: background removal skipped (ImageMagick/Python not found).");
        }
      } finally {
        fs.promises.unlink(tmpIn).catch(() => {
        });
        fs.promises.unlink(tmpOut).catch(() => {
        });
      }
    }
    await this.app.vault.adapter.writeBinary(relativePath, toArrayBuffer(finalBuffer));
    this.pendingFilename = null;
    this.setStatus("embedded");
    new import_obsidian2.Notice(`iODraw: embedded ${filename}`);
    window.setTimeout(() => this.setStatus("ready"), 3e3);
  }
  async ensureFolder(folder) {
    if (!folder)
      return;
    const adapter = this.app.vault.adapter;
    if (!await adapter.exists(folder)) {
      await adapter.mkdir(folder);
    }
  }
};
function toArrayBuffer(buffer) {
  const ab = new ArrayBuffer(buffer.byteLength);
  new Uint8Array(ab).set(buffer);
  return ab;
}
