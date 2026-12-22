// Captures the clone screens for replica-diff and visual review.
// Needs the dev server on :3000 and the real AniList API (read only).
import { chromium, devices } from "@playwright/test";
import fs from "node:fs";

const BASE = process.env.SHOT_BASE || "http://127.0.0.1:3000";
const OUT = "replica/clone-screens";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({
  ...devices["Pixel 7"],
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

async function settle(ms = 1200) {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForTimeout(ms);
}

await page.goto(BASE + "/#/", { waitUntil: "networkidle" }).catch(() => undefined);
await page.evaluate(() => {
  const now = Date.now();
  localStorage.setItem("gydust.v1.settings", JSON.stringify({ displayName: "Rina", autoplayNext: true }));
  localStorage.setItem(
    "gydust.v1.favorites",
    JSON.stringify([
      { animeId: 154587, title: "Frieren: Beyond Journey's End", cover: "", color: "#6fa8dc", episodes: 28, addedAt: now },
      { animeId: 21, title: "One Piece", cover: "", color: "#e8b23a", episodes: 1100, addedAt: now - 1000 },
    ]),
  );
  localStorage.setItem(
    "gydust.v1.progress",
    JSON.stringify([
      { animeId: 21, episode: 1085, position: 640, duration: 1440, finished: false, title: "One Piece", cover: "", updatedAt: now },
    ]),
  );
  localStorage.removeItem("gydust.cache.v1.season:WINTER:2026");
});

await page.reload({ waitUntil: "networkidle" }).catch(() => undefined);
await page.waitForTimeout(800);

const shots = [
  ["S01", "/#/", async () => page.getByRole("heading", { name: "Sedang ramai" }).waitFor({ timeout: 15000 })],
  ["S02", "/#/search?q=frieren", async () => page.getByRole("link", { name: /Frieren/ }).first().waitFor({ timeout: 15000 })],
  ["S03", "/#/anime/154587", async () => page.getByRole("heading", { level: 1, name: /Frieren/ }).waitFor({ timeout: 15000 })],
  ["S04", "/#/watch/154587/1", async () => page.getByRole("heading", { level: 1, name: /Frieren/ }).waitFor({ timeout: 15000 })],
  ["S05", "/#/library", async () => page.getByRole("heading", { name: "Riwayat", exact: true }).waitFor()],
  ["S06", "/#/library?tab=watchlist", async () => page.getByRole("link", { name: /Frieren/ }).first().waitFor()],
  ["S07", "/#/schedule", async () => page.getByRole("button", { name: "Hari ini" }).waitFor({ timeout: 15000 })],
  ["S08", "/#/updates", async () => page.locator("main .list-row").first().waitFor({ timeout: 15000 })],
  ["S09", "/#/settings", async () => page.getByRole("heading", { name: "Pengaturan" }).waitFor()],
  ["S10", "/#/about", async () => page.getByRole("heading", { level: 1 }).waitFor()],
  ["S11", "/#/design", async () => page.getByRole("heading", { name: "Sistem desain Gydust" }).waitFor()],
];

for (const [id, path, ready] of shots) {
  await page.goto(BASE + path);
  await page.evaluate(() => window.scrollTo(0, 0));
  await ready().catch(() => undefined);
  await settle();
  await page.screenshot({ path: `${OUT}/${id}.png` });
  console.log("shot", id);
}

// Desktop width check (design spec asks for 1440 too).
const desk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const dp = await desk.newPage();
await dp.goto(BASE + "/#/", { waitUntil: "networkidle" }).catch(() => undefined);
await dp.evaluate(() => {
  const now = Date.now();
  localStorage.setItem("gydust.v1.settings", JSON.stringify({ displayName: "Rina", autoplayNext: true }));
  localStorage.setItem(
    "gydust.v1.favorites",
    JSON.stringify([{ animeId: 154587, title: "Frieren: Beyond Journey's End", cover: "", color: "#6fa8dc", episodes: 28, addedAt: now }]),
  );
});
await dp.goto(BASE + "/#/");
await dp.getByRole("heading", { name: "Sedang ramai" }).waitFor({ timeout: 15000 }).catch(() => undefined);
await dp.waitForLoadState("networkidle").catch(() => undefined);
await dp.waitForTimeout(1200);
await dp.screenshot({ path: `${OUT}/S01-desktop.png` });
await dp.goto(BASE + "/#/anime/154587");
await dp.getByRole("heading", { level: 1 }).waitFor({ timeout: 15000 }).catch(() => undefined);
await dp.waitForLoadState("networkidle").catch(() => undefined);
await dp.waitForTimeout(1000);
await dp.screenshot({ path: `${OUT}/S03-desktop.png` });
console.log("shots done, errors:", JSON.stringify(errors.slice(0, 5)));
await browser.close();
