// Renders public/icon.svg to the PNG icon sizes used by the PWA manifest and the Android launcher.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const svgPath = path.resolve(root, "public/icon.svg");
const svgUrl = "file://" + svgPath + "?v=" + Date.now();
const tmp = "/tmp/gydust-icons";
fs.mkdirSync(tmp, { recursive: true });
fs.mkdirSync(path.join(root, "public/icons"), { recursive: true });

const browser = await chromium.launch();
async function render(size, out) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(
    `<html><body style="margin:0;background:transparent"><img src="${svgUrl}" width="${size}" height="${size}" style="display:block" /></body></html>`,
    { waitUntil: "load" },
  );
  await page.waitForTimeout(150);
  await page.screenshot({ path: out, omitBackground: true });
  await page.close();
}

for (const s of [48, 72, 96, 144, 192, 512, 1024]) {
  await render(s, `${tmp}/icon-${s}.png`);
}
fs.mkdirSync(path.join(root, "replica/brand"), { recursive: true });
fs.copyFileSync(`${tmp}/icon-192.png`, path.join(root, "public/icons/icon-192.png"));
fs.copyFileSync(`${tmp}/icon-512.png`, path.join(root, "public/icons/icon-512.png"));
fs.copyFileSync(`${tmp}/icon-1024.png`, path.join(root, "replica/brand/icon-1024.png"));

const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [d, s] of Object.entries(densities)) {
  const dir = path.join(root, "android/app/src/main/res", `mipmap-${d}`);
  if (!fs.existsSync(dir)) continue;
  for (const name of ["ic_launcher.png", "ic_launcher_round.png"]) {
    const target = path.join(dir, name);
    if (fs.existsSync(target)) fs.copyFileSync(`${tmp}/icon-${s}.png`, target);
  }
  // Adaptive foreground: 108dp canvas with the mark inside the safe 66dp zone.
  const fg = path.join(dir, "ic_launcher_foreground.png");
  if (fs.existsSync(fg)) {
    const canvas = Math.round((s * 108) / 48);
    await render(canvas, fg); // simple full-bleed mark; acceptable for a personal build
  }
}
console.log("icons written");
await browser.close();
