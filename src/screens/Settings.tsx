import { type ChangeEvent, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Sheet } from "../components/ui";
import {
  clearAll,
  exportData,
  getFavorites,
  getHistory,
  getOffline,
  getSettings,
  importData,
  saveSettings,
  useStoreVersion,
} from "../lib/store";
import { dayKey, fmtDateTime } from "../lib/format";
import { toast } from "../lib/toast";
import { connectDrive, disconnectDrive, syncDrive, useDrive } from "../lib/drive";

export default function SettingsScreen() {
  useStoreVersion();
  const settings = getSettings();
  const [name, setName] = useState(settings.displayName);
  const [sheet, setSheet] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function saveName() {
    saveSettings({ displayName: name.trim().slice(0, 40) });
    toast("Nama disimpan", "success");
  }

  function exportBackup() {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gydust-cadangan-${dayKey(Date.now())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Cadangan diunduh", "success");
  }

  async function importBackup(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text().catch(() => "");
    const res = importData(text);
    if (res.ok) {
      toast(`Cadangan dipulihkan: ${res.counts}`, "success");
      setName(getSettings().displayName);
    } else {
      toast(res.error, "error");
    }
    e.target.value = "";
  }

  return (
    <div>
      <h1 className="page-title">Pengaturan</h1>
      <p className="page-sub">Data utama tinggal di perangkat ini. Cadangan bisa disimpan ke file atau Google Drive.</p>

      <section className="settings-group" aria-label="Profil">
        <h2>Profil</h2>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="display-name">Nama panggilan</label>
          <input
            id="display-name"
            type="text"
            maxLength={40}
            placeholder="Nama untuk sapaan di Beranda"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveName();
            }}
          />
          <p className="hint">Dipakai hanya untuk sapaan di Beranda.</p>
        </div>
        <div>
          <Button variant="secondary" size="sm" onClick={saveName} disabled={name.trim() === settings.displayName}>
            Simpan nama
          </Button>
        </div>
      </section>

      <section className="settings-group" aria-label="Pemutar">
        <h2>Pemutar</h2>
        <div className="setting-row">
          <div className="grow">
            <span className="setting-label" id="autoplay-label">
              Putar episode berikutnya otomatis
            </span>
            <p className="setting-hint">Setelah episode selesai, lanjut ke episode berikutnya.</p>
          </div>
          <button
            type="button"
            role="switch"
            className="toggle"
            aria-checked={settings.autoplayNext}
            aria-labelledby="autoplay-label"
            onClick={() => saveSettings({ autoplayNext: !settings.autoplayNext })}
          />
        </div>
      </section>

      <section className="settings-group" aria-label="Data">
        <h2>Data di perangkat</h2>
        <p className="setting-hint">
          {getFavorites().length} daftar tonton · {getHistory().length} riwayat · {getOffline().length} item offline
        </p>
        <div className="row-actions">
          <Button variant="secondary" size="sm" onClick={exportBackup}>
            Ekspor cadangan
          </Button>
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
            Impor cadangan
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Pilih file cadangan Gydust" onChange={importBackup} />
          <Button variant="danger" size="sm" onClick={() => setSheet(true)}>
            Hapus semua data
          </Button>
        </div>
      </section>

      <DriveSection />

      <section className="settings-group" aria-label="Tentang">
        <h2>Tentang</h2>
        <p className="setting-hint">
          Gydust 1.0.0. Katalog dan jadwal dari AniList. Video diputar dari sumber yang kamu tambahkan sendiri; aplikasi ini tidak menyimpan video anime.
        </p>
        <div className="row-actions">
          <Link to="/about" className="btn btn-secondary btn-sm">
            Tentang Gydust
          </Link>
          <Link to="/design" className="btn btn-ghost btn-sm">
            Sistem desain
          </Link>
        </div>
      </section>

      <Sheet open={sheet} title="Hapus semua data?" onClose={() => setSheet(false)}>
        <p className="page-sub">
          Daftar tonton, riwayat, sumber video, dan pengaturan di perangkat ini akan dihapus. Tindakan ini tidak bisa dibatalkan.
        </p>
        <div className="row-actions">
          <Button
            variant="danger"
            onClick={() => {
              clearAll();
              setSheet(false);
              setName("");
              toast("Semua data dihapus", "success");
            }}
          >
            Ya, hapus semua
          </Button>
          <Button variant="secondary" onClick={() => setSheet(false)}>
            Batal
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

function DriveSection() {
  const drive = useDrive();
  const [busy, setBusy] = useState(false);
  const idle = drive.activity === "idle" && !busy;

  async function run(fn: () => Promise<{ ok: boolean; message: string }>) {
    if (busy || drive.activity !== "idle") return;
    setBusy(true);
    const res = await fn();
    setBusy(false);
    toast(res.message, res.ok ? "success" : "error");
  }

  return (
    <section className="settings-group" aria-label="Google Drive">
      <h2>Google Drive</h2>
      {!drive.supported ? (
        <p className="setting-hint">Sinkron Google Drive hanya ada di aplikasi Android. Di browser, data tersimpan di perangkat ini saja.</p>
      ) : !drive.connected ? (
        <>
          <p className="setting-hint">
            Simpan daftar tonton, riwayat, sumber, dan pengaturan ke folder Gydust di Google Drive milikmu. Hanya akun Google kamu yang bisa membukanya.
          </p>
          <div className="row-actions">
            <Button variant="secondary" size="sm" onClick={() => run(connectDrive)} disabled={!idle}>
              {drive.activity === "connecting" ? "Menghubungkan…" : "Hubungkan Google Drive"}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="setting-hint">
            Tersambung sebagai {drive.email}. {drive.lastSyncAt ? `Terakhir sinkron ${fmtDateTime(drive.lastSyncAt)}.` : "Belum pernah sinkron."}
          </p>
          <div className="row-actions">
            <Button variant="secondary" size="sm" onClick={() => run(() => syncDrive({ manual: true }))} disabled={!idle}>
              {drive.activity === "syncing" ? "Menyinkronkan…" : "Sinkronkan sekarang"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => run(disconnectDrive)} disabled={!idle}>
              Putuskan
            </Button>
          </div>
        </>
      )}
      {drive.supported && drive.error && (
        <p className="setting-hint" role="status">
          {drive.error}
        </p>
      )}
    </section>
  );
}
