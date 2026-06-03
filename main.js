var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => IODrawPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var IODrawPlugin = class extends import_obsidian.Plugin {
  async onload() {
    this.statusBarItem = this.addStatusBarItem();
    this.statusBarItem.setText("iPad: ready");
    this.addCommand({
      id: "draw-on-ipad",
      name: "Draw on iPad",
      callback: () => this.startDrawingSession()
    });
    this.addRibbonIcon("pencil", "Draw on iPad", () => this.startDrawingSession());
    console.log("iODraw plugin loaded");
  }
  startDrawingSession() {
    new import_obsidian.Notice("iODraw: command fired (template mode)");
    this.statusBarItem.setText("iPad: waiting...");
    setTimeout(() => this.statusBarItem.setText("iPad: ready"), 3e3);
  }
  onunload() {
    console.log("iODraw plugin unloaded");
  }
};
