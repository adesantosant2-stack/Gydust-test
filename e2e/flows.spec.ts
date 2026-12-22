import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mockAniList, seedProgress } from "./mock";

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${String(e)}`));
  return errors;
}

test.describe("F01 cari dan buka anime", () => {
  test("dari Beranda ke player lewat pencarian", async ({ page }) => {
    await mockAniList(page);
    const errors = collectErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /^Halo/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sedang ramai" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Tandai episode 1 selesai" })).toHaveCount(0);

    // 1: open search from the shortcut
    await page.getByRole("link", { name: /Cari judul atau genre/ }).click();
    await expect(page).toHaveURL(/#\/search$/);

    // 2: type the title
    await page.getByLabel("Cari anime").fill("one");
    await expect(page.getByRole("link", { name: /^One Piece/ }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /^Frieren/ })).toHaveCount(0);

    // 3: open the detail
    await page.getByRole("link", { name: /^One Piece/ }).first().click();
    await expect(page).toHaveURL(/#\/anime\/21$/);
    await expect(page.getByRole("heading", { level: 1, name: "One Piece" })).toBeVisible();
    await expect(page.getByText("Skor 88%")).toBeVisible();

    // 4: tap episode 1
    await page.getByRole("link", { name: "Tonton episode 1", exact: true }).click();
    await expect(page).toHaveURL(/#\/watch\/21\/1$/);
    await expect(page.getByText("Belum ada sumber untuk episode ini.")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("genre filter and no results", async ({ page }) => {
    await mockAniList(page);
    await page.goto("/#/search");
    await page.getByRole("button", { name: "Fantasy" }).click();
    await expect(page.getByRole("link", { name: /^Frieren/ }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /^One Piece/ })).toHaveCount(0);

    await page.getByLabel("Cari anime").fill("zzzz");
    await expect(page.getByText("Tidak ada judul yang cocok")).toBeVisible();
    await page.getByRole("button", { name: "Reset pencarian" }).click();
    await expect(page.getByRole("link", { name: /^One Piece/ }).first()).toBeVisible();
  });

  test("home shows an error state and recovers on retry", async ({ page }) => {
    await mockAniList(page, { failHome: true });
    await page.goto("/");
    await expect(page.getByRole("alert").first()).toContainText("Katalog membalas dengan kode 500");
    await expect(page.getByRole("button", { name: "Coba lagi" }).first()).toBeVisible();
    // now let the API answer and retry
    await page.unroute("https://graphql.anilist.co/**");
    await mockAniList(page);
    await page.getByRole("button", { name: "Coba lagi" }).first().click();
    await expect(page.getByRole("heading", { name: "Sedang ramai" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^One Piece/ }).first()).toBeVisible();
  });

  test("detail error state recovers on retry", async ({ page }) => {
    await mockAniList(page, { failDetail: true });
    await page.goto("/#/anime/21");
    await expect(page.getByRole("alert")).toContainText("kode 502");
    await page.unroute("https://graphql.anilist.co/**");
    await mockAniList(page);
    await page.getByRole("button", { name: "Coba lagi" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "One Piece" })).toBeVisible();
  });
});

test.describe("F02 sumber video milik sendiri", () => {
  test("validasi lalu simpan tautan, pilih beberapa sumber, hapus", async ({ page }) => {
    await mockAniList(page);
    await page.goto("/#/watch/21/1");
    await expect(page.getByText("Belum ada sumber untuk episode ini.")).toBeVisible();

    await page.getByRole("button", { name: "Tambah sumber video" }).click();
    const dialog = page.getByRole("dialog", { name: "Sumber episode 1" });
    await expect(dialog).toBeVisible();

    // empty submit
    await dialog.getByRole("button", { name: "Simpan sumber" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Tautan video wajib diisi.");

    // invalid submit
    await dialog.getByLabel("Tautan video").fill("bukan tautan");
    await dialog.getByRole("button", { name: "Simpan sumber" }).click();
    await expect(dialog.getByRole("alert")).toContainText("http:// atau https://");

    // valid submit
    await page.route("https://media.test/**", (r) => r.fulfill({ status: 200, contentType: "video/mp4", body: "" }));
    await dialog.getByLabel("Tautan video").fill("https://media.test/ep1.mp4");
    await dialog.getByLabel("Nama sumber (opsional)").fill("Server A");
    await dialog.getByRole("button", { name: "Simpan sumber" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator(".source-item")).toHaveCount(1);
    await expect(page.getByText("https://media.test/ep1.mp4")).toBeVisible();
    await expect(page.locator("video")).toHaveCount(1);

    // add a second source; the form starts clean again
    await page.getByRole("button", { name: "Sumber", exact: true }).click();
    const dialog2 = page.getByRole("dialog");
    await expect(dialog2.getByLabel("Tautan video")).toHaveValue("");
    await dialog2.getByLabel("Tautan video").fill("https://media.test/ep1-hd.mp4");
    await dialog2.getByLabel("Nama sumber (opsional)").fill("Server B");
    await dialog2.getByRole("button", { name: "Simpan sumber" }).click();
    await expect(page.locator(".source-item")).toHaveCount(2);
    await page.getByRole("button", { name: "Server B https://media.test/ep1-hd.mp4" }).click();
    await expect(page.locator(".source-item").nth(1)).toHaveClass(/active/);

    // delete the active source
    await page.getByRole("button", { name: "Hapus sumber Server B" }).click();
    await expect(page.locator(".source-item")).toHaveCount(1);

    // stored in localStorage
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("gydust.v1.sources") || "[]"));
    expect(stored).toHaveLength(1);
    expect(stored[0].url).toBe("https://media.test/ep1.mp4");
  });

  test("bad catalog does not block the player", async ({ page }) => {
    await mockAniList(page, { failDetail: true });
    await page.goto("/#/watch/21/1");
    await expect(page.getByRole("button", { name: "Tambah sumber video" })).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("kode 502");
    await expect(page.getByRole("heading", { level: 1, name: "Anime #21" })).toBeVisible();
  });
});

test.describe("F03 lanjut menonton", () => {
  test("Beranda menampilkan kartu lanjut dan membuka posisi terakhir", async ({ page }) => {
    await mockAniList(page);
    await seedProgress(page);
    const errors = collectErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Lanjutkan menonton" })).toBeVisible();
    await page.getByRole("link", { name: /One Piece.*Episode 2/ }).click();
    await expect(page).toHaveURL(/#\/watch\/21\/2$/);
    await expect(page.getByRole("heading", { level: 1, name: "One Piece" })).toBeVisible();
    await expect(page.getByText("Episode 2 dari 12")).toBeVisible();

    await page.goto("/#/library");
    await expect(page.getByRole("link", { name: /Lanjutkan\s*One Piece Episode 2/i })).toBeVisible();
    await expect(page.getByText("10:00 dari 24:00")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("first run shows the onboarding empty state", async ({ page }) => {
    await mockAniList(page);
    await page.goto("/");
    await expect(page.getByText("Belum ada tontonan")).toBeVisible();
    await page.getByRole("link", { name: "Cari anime" }).last().click();
    await expect(page).toHaveURL(/#\/search$/);
  });
});

test.describe("F04 ikuti anime dan pembaruan", () => {
  test("ikuti, lihat daftar, lihat pembaruan, lalu lepas", async ({ page }) => {
    await mockAniList(page);
    const errors = collectErrors(page);
    await page.goto("/#/anime/21");
    const follow = page.getByRole("button", { name: "Ikuti", exact: true });
    await expect(follow).toHaveAttribute("aria-pressed", "false");
    await follow.click();
    await expect(page.getByRole("button", { name: "Diikuti" })).toHaveAttribute("aria-pressed", "true");

    // bell badge in the top bar
    await expect(page.getByRole("link", { name: "Pembaruan, 1 baru" })).toBeVisible();

    // watchlist tab
    await page.goto("/#/library?tab=watchlist");
    await expect(page.getByRole("link", { name: /^One Piece/ }).first()).toBeVisible();

    // updates page
    await page.goto("/#/updates");
    await expect(page.getByText("Episode 12 sudah tayang")).toBeVisible();
    await page.getByRole("link", { name: /One Piece/ }).click();
    await expect(page).toHaveURL(/#\/anime\/21$/);

    // unfollow from the detail page, updates go empty
    await page.getByRole("button", { name: "Diikuti" }).click();
    await page.goto("/#/updates");
    await expect(page.getByText("Belum ada yang diikuti")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("watchlist remove button works", async ({ page }) => {
    await mockAniList(page);
    await page.goto("/#/anime/154587");
    await page.getByRole("button", { name: "Ikuti", exact: true }).click();
    await expect(page.getByRole("button", { name: "Diikuti" })).toHaveAttribute("aria-pressed", "true");
    await page.goto("/#/library?tab=watchlist");
    await expect(page.getByRole("link", { name: /^Frieren/ }).first()).toBeVisible();
    await page.getByRole("button", { name: "Hapus Frieren: Beyond Journey's End dari daftar" }).click();
    await expect(page.getByText("Daftar tonton kosong")).toBeVisible();
  });
});

test.describe("F05 tandai episode selesai", () => {
  test("tandai, lihat di riwayat, batalkan", async ({ page }) => {
    await mockAniList(page);
    await page.goto("/#/anime/154587");
    const mark = page.getByRole("button", { name: "Tandai episode 1 selesai" });
    await mark.click();
    await expect(page.getByRole("button", { name: "Batalkan tanda episode 1 selesai" })).toHaveAttribute("aria-pressed", "true");

    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("gydust.v1.progress") || "[]"));
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ animeId: 154587, episode: 1, finished: true });

    // watch screen reflects it
    await page.getByRole("link", { name: "Tonton episode 1", exact: true }).click();
    await expect(page.getByRole("button", { name: "Batalkan selesai" })).toBeVisible();
    await page.getByRole("button", { name: "Batalkan selesai" }).click();
    await expect(page.getByRole("button", { name: "Tandai selesai" })).toBeVisible();

    await page.goto("/#/library");
    await expect(page.getByText("Belum ada riwayat")).toBeVisible();
  });

  test("delete a history row", async ({ page }) => {
    await mockAniList(page);
    await seedProgress(page);
    await page.goto("/#/library");
    await page.getByRole("button", { name: "Hapus riwayat One Piece episode 2" }).click();
    await expect(page.getByText("Belum ada riwayat")).toBeVisible();
    await page.getByRole("link", { name: "Beranda", exact: true }).click();
    await expect(page.getByText("Belum ada tontonan")).toBeVisible();
  });
});

test.describe("F06 jadwal rilis", () => {
  test("hari ini dan besok, lalu buka detail", async ({ page }) => {
    await mockAniList(page);
    const errors = collectErrors(page);
    await page.goto("/#/schedule");
    await expect(page.getByRole("button", { name: "Hari ini" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("link", { name: /One Piece/ })).toBeVisible();
    await expect(page.getByText("Ep 13")).toBeVisible();

    await page.getByRole("button", { name: "Besok" }).click();
    await expect(page.getByRole("link", { name: /Frieren/ })).toBeVisible();

    await page.getByRole("link", { name: /Frieren/ }).click();
    await expect(page).toHaveURL(/#\/anime\/154587$/);
    expect(errors).toEqual([]);
  });
});

test.describe("F07 kelola data pribadi", () => {
  test("nama, ekspor, impor, lalu hapus semua", async ({ page }) => {
    await mockAniList(page);
    const errors = collectErrors(page);
    await page.goto("/#/settings");

    // name
    await page.getByLabel("Nama panggilan").fill("Rina");
    await page.getByRole("button", { name: "Simpan nama" }).click();
    await expect(page.getByText("Nama disimpan")).toBeVisible();

    // autoplay toggle
    const toggle = page.getByRole("switch", { name: "Putar episode berikutnya otomatis" });
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");

    // follow something so the backup has content
    await page.goto("/#/anime/21");
    await page.getByRole("button", { name: "Ikuti", exact: true }).click();
    await expect(page.getByText("Ditambahkan ke daftar tonton")).toBeVisible();

    // export
    await page.goto("/#/settings");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Ekspor cadangan" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^gydust-cadangan-\d{4}-\d{2}-\d{2}\.json$/);
    const path = await download.path();
    const fs = await import("node:fs/promises");
    const text = await fs.readFile(path, "utf8");
    const parsed = JSON.parse(text);
    expect(parsed.app).toBe("gydust");
    expect(parsed.favorites).toHaveLength(1);

    // clear everything
    await page.getByRole("button", { name: "Hapus semua data" }).click();
    const dialog = page.getByRole("dialog", { name: "Hapus semua data?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Ya, hapus semua" }).click();
    await expect(page.getByText("Semua data dihapus")).toBeVisible();
    await page.goto("/");
    await expect(page.getByText("Belum ada tontonan")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Halo" })).toBeVisible();

    // import a bad file
    await page.goto("/#/settings");
    const badInput = page.getByLabel("Pilih file cadangan Gydust");
    await badInput.setInputFiles({ name: "rusak.json", mimeType: "application/json", buffer: Buffer.from("bukan json") });
    await expect(page.getByText("File bukan JSON yang valid.")).toBeVisible();

    // import the good backup
    await badInput.setInputFiles({ name: "cadangan.json", mimeType: "application/json", buffer: Buffer.from(text, "utf8") });
    await expect(page.getByText(/Cadangan dipulihkan: 1 daftar/)).toBeVisible();
    await page.goto("/#/library?tab=watchlist");
    await expect(page.getByRole("link", { name: /^One Piece/ }).first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("wrong backup type and foreign JSON are rejected", async ({ page }) => {
    await mockAniList(page);
    await page.goto("/#/settings");
    const input = page.getByLabel("Pilih file cadangan Gydust");
    await input.setInputFiles({ name: "lain.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ app: "aplikasi-lain" })) });
    await expect(page.getByText("File ini bukan cadangan Gydust.")).toBeVisible();
    await input.setInputFiles({ name: "kurang.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ app: "gydust", favorites: [] })) });
    await expect(page.getByText("Cadangan tidak lengkap. Ekspor ulang dari Gydust.")).toBeVisible();
  });
});

test.describe("aksesibilitas", () => {
  const screens: { name: string; path: string }[] = [
    { name: "Beranda", path: "/" },
    { name: "Cari", path: "/#/search?q=one" },
    { name: "Detail", path: "/#/anime/21" },
    { name: "Tonton", path: "/#/watch/21/1" },
    { name: "Saya", path: "/#/library" },
    { name: "Jadwal", path: "/#/schedule" },
    { name: "Pembaruan", path: "/#/updates" },
    { name: "Pengaturan", path: "/#/settings" },
    { name: "Tentang", path: "/#/about" },
    { name: "Sistem desain", path: "/#/design" },
  ];

  for (const s of screens) {
    test(`axe: ${s.name}`, async ({ page }) => {
      await mockAniList(page);
      await seedProgress(page);
      await page.goto(s.path);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
