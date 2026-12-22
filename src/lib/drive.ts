import { useSyncExternalStore } from "react";
import { exportData, getUpdatedAt, importData, onStoreChange } from "./store";
import { clearAccessToken, ConsentRequiredError, getAccessToken, isDriveSupported } from "./driveAuth";

const CONN_KEY = "gydust.drive.v1.conn";
const FILE_NAME = "gydust.json";
const FOLDER_NAME = "Gydust";
const DRIVE_API = "https://www.googleapis.com/drive/v3";
const UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";
const BOUNDARY = "gydustSnapshotBoundary7f3a";
const MIME_FOLDER = "application/vnd.google-apps.folder";

type Conn = { email: string; lastSyncAt: number | null; fileId?: string; folderId?: string };
type Activity = "idle" | "connecting" | "syncing" | "disconnecting";

export type DriveSnapshot = {
  supported: boolean;
  connected: boolean;
  email: string;
  lastSyncAt: number | null;
  activity: Activity;
  error: string;
};

export type DriveResult = { ok: boolean; message: string };

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "HttpError";
  }
}

function loadConn(): Conn | null {
  try {
    const raw = localStorage.getItem(CONN_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Partial<Conn>;
    if (!c || typeof c.email !== "string" || !c.email) return null;
    return {
      email: c.email,
      lastSyncAt: typeof c.lastSyncAt === "number" ? c.lastSyncAt : null,
      fileId: typeof c.fileId === "string" ? c.fileId : undefined,
      folderId: typeof c.folderId === "string" ? c.folderId : undefined,
    };
  } catch {
    return null;
  }
}

function saveConn(c: Conn | null) {
  try {
    if (c) localStorage.setItem(CONN_KEY, JSON.stringify(c));
    else localStorage.removeItem(CONN_KEY);
  } catch {
    // Storage blocked: keep the in-memory state.
  }
}

let conn: Conn | null = loadConn();
let activity: Activity = "idle";
let error = "";
const listeners = new Set<() => void>();

function build(): DriveSnapshot {
  return {
    supported: isDriveSupported(),
    connected: Boolean(conn?.email),
    email: conn?.email || "",
    lastSyncAt: conn?.lastSyncAt ?? null,
    activity,
    error,
  };
}

let snapshot: DriveSnapshot = build();

function emitDrive() {
  snapshot = build();
  listeners.forEach((l) => l());
}

function subscribeDrive(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useDrive(): DriveSnapshot {
  return useSyncExternalStore(subscribeDrive, () => snapshot, () => snapshot);
}

// ------------------------------------------------------------------- REST calls

async function driveFetch(url: string, token: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    let detail = "";
    try {
      const j = (await res.json()) as { error?: { message?: string } };
      detail = j?.error?.message || "";
    } catch {
      // Body was not JSON.
    }
    throw new HttpError(res.status, detail || `Google Drive membalas kode ${res.status}.`);
  }
  return res;
}

async function withToken<T>(prompt: boolean, fn: (token: string) => Promise<T>): Promise<T> {
  let token = await getAccessToken({ prompt });
  try {
    return await fn(token);
  } catch (e) {
    if (e instanceof HttpError && e.status === 401) {
      clearAccessToken();
      token = await getAccessToken({ prompt, force: true });
      return await fn(token);
    }
    throw e;
  }
}

type RemoteFile = { id: string; name?: string; modifiedTime?: string };

async function findFile(token: string): Promise<RemoteFile | null> {
  if (conn?.fileId) {
    try {
      const res = await driveFetch(`${DRIVE_API}/files/${encodeURIComponent(conn.fileId)}?fields=id,name,trashed`, token);
      const meta = (await res.json()) as { id?: string; name?: string; trashed?: boolean };
      if (meta && meta.id && !meta.trashed) return { id: meta.id, name: meta.name };
    } catch (e) {
      if (!(e instanceof HttpError) || e.status !== 404) throw e;
    }
    conn = { ...conn, fileId: undefined };
    saveConn(conn);
  }
  const q = encodeURIComponent(`name = '${FILE_NAME}' and trashed = false`);
  const order = encodeURIComponent("modifiedTime desc");
  const res = await driveFetch(
    `${DRIVE_API}/files?q=${q}&spaces=drive&fields=${encodeURIComponent("files(id,name,modifiedTime)")}&orderBy=${order}&pageSize=10`,
    token,
  );
  const data = (await res.json()) as { files?: RemoteFile[] };
  const files = Array.isArray(data.files) ? data.files : [];
  if (!files.length) return null;
  const f = files[0];
  if (conn) {
    conn = { ...conn, fileId: f.id };
    saveConn(conn);
  }
  return f;
}

async function ensureFolder(token: string): Promise<string> {
  if (conn?.folderId) return conn.folderId;
  const q = encodeURIComponent(`name = '${FOLDER_NAME}' and mimeType = '${MIME_FOLDER}' and trashed = false`);
  const res = await driveFetch(
    `${DRIVE_API}/files?q=${q}&spaces=drive&fields=${encodeURIComponent("files(id,name)")}&pageSize=10`,
    token,
  );
  const data = (await res.json()) as { files?: { id?: string }[] };
  const found = Array.isArray(data.files) && data.files[0]?.id;
  if (found) {
    conn = { ...conn!, folderId: found };
    saveConn(conn);
    return found;
  }
  const created = await driveFetch(`${DRIVE_API}/files?fields=id`, token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: MIME_FOLDER }),
  });
  const meta = (await created.json()) as { id: string };
  conn = { ...conn!, folderId: meta.id };
  saveConn(conn);
  return meta.id;
}

async function downloadSnapshot(token: string, fileId: string): Promise<string | null> {
  try {
    const res = await driveFetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`, token);
    return await res.text();
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return null;
    throw e;
  }
}

function multipartBody(metadata: Record<string, unknown>, content: string): string {
  return [
    `--${BOUNDARY}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${BOUNDARY}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    content,
    `--${BOUNDARY}--`,
    "",
  ].join("\r\n");
}

async function pushSnapshot(token: string): Promise<RemoteFile> {
  const content = exportData();
  const headers = { "Content-Type": `multipart/related; boundary=${BOUNDARY}` };
  const existing = await findFile(token);
  if (existing) {
    const res = await driveFetch(
      `${UPLOAD_API}/files/${encodeURIComponent(existing.id)}?uploadType=multipart&fields=id,name,modifiedTime`,
      token,
      { method: "PATCH", headers, body: multipartBody({ name: FILE_NAME, mimeType: "application/json" }, content) },
    );
    return (await res.json()) as RemoteFile;
  }
  const folderId = await ensureFolder(token);
  const res = await driveFetch(`${UPLOAD_API}/files?uploadType=multipart&fields=id,name,modifiedTime`, token, {
    method: "POST",
    headers,
    body: multipartBody({ name: FILE_NAME, mimeType: "application/json", parents: [folderId] }, content),
  });
  const meta = (await res.json()) as RemoteFile;
  if (conn && meta.id) {
    conn = { ...conn, fileId: meta.id };
    saveConn(conn);
  }
  return meta;
}

// ------------------------------------------------------------------ sync logic

function describeError(e: unknown): string {
  if (e instanceof ConsentRequiredError) {
    return "Izin Google perlu diperbarui. Tekan Sinkronkan sekarang lalu izinkan lagi.";
  }
  if (e instanceof HttpError) {
    if (e.status === 401 || e.status === 403) {
      return "Google menolak akses. Pastikan Google Drive API aktif dan izin diberikan.";
    }
    return `Google Drive bermasalah (kode ${e.status}). Coba lagi nanti.`;
  }
  const msg = e instanceof Error ? e.message : "";
  if (!msg || /failed to fetch|networkerror|load failed|network request failed/i.test(msg)) {
    return "Tidak bisa terhubung ke Google Drive. Periksa koneksi lalu coba lagi.";
  }
  return msg;
}

async function syncOnce(prompt: boolean): Promise<{ changed: "push" | "pull" | "none"; message: string }> {
  return withToken(prompt, async (token) => {
    const remoteFile = await findFile(token);
    if (!remoteFile) {
      await pushSnapshot(token);
      return { changed: "push" as const, message: "Data perangkat disimpan ke Google Drive." };
    }
    const text = await downloadSnapshot(token, remoteFile.id);
    let remoteAt = -1;
    if (text !== null) {
      try {
        const parsed = JSON.parse(text) as { app?: string; updatedAt?: number };
        if (parsed && parsed.app === "gydust") remoteAt = Number(parsed.updatedAt) || 0;
      } catch {
        remoteAt = -1;
      }
    }
    const localAt = getUpdatedAt();
    if (remoteAt < 0) {
      await pushSnapshot(token);
      return { changed: "push" as const, message: "Data perangkat disimpan ke Google Drive." };
    }
    if (localAt > remoteAt) {
      await pushSnapshot(token);
      return { changed: "push" as const, message: "Perubahan perangkat disimpan ke Google Drive." };
    }
    if (remoteAt > localAt) {
      const res = importData(text!, { useUpdatedAt: true });
      if (!res.ok) throw new Error(res.error);
      return { changed: "pull" as const, message: `Data diambil dari Google Drive: ${res.counts}.` };
    }
    return { changed: "none" as const, message: "Data sudah sama dengan Google Drive." };
  });
}

export async function syncDrive(opts: { manual?: boolean } = {}): Promise<DriveResult> {
  const manual = opts.manual !== false;
  if (!isDriveSupported()) return { ok: false, message: "Google Drive hanya tersedia di aplikasi Android." };
  if (!conn?.email) return { ok: false, message: "Google Drive belum tersambung." };
  if (activity !== "idle") return { ok: false, message: "Sinkron masih berjalan." };
  activity = "syncing";
  error = "";
  emitDrive();
  try {
    const out = await syncOnce(manual);
    conn = { ...conn, lastSyncAt: Date.now() };
    saveConn(conn);
    activity = "idle";
    emitDrive();
    return { ok: true, message: out.message };
  } catch (e) {
    const msg = describeError(e);
    activity = "idle";
    error = msg;
    emitDrive();
    return { ok: false, message: msg };
  }
}

export async function connectDrive(): Promise<DriveResult> {
  if (!isDriveSupported()) return { ok: false, message: "Google Drive hanya tersedia di aplikasi Android." };
  if (activity !== "idle") return { ok: false, message: "Tunggu proses lain selesai." };
  activity = "connecting";
  error = "";
  emitDrive();
  try {
    const token = await getAccessToken({ prompt: true, force: true });
    let email = "";
    try {
      const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const info = (await res.json()) as { email?: string };
        email = info.email || "";
      }
    } catch {
      // Email is only a label; continue without it.
    }
    conn = { email: email || "Akun Google", lastSyncAt: null };
    saveConn(conn);
    activity = "idle";
    emitDrive();
  } catch (e) {
    const msg = describeError(e);
    activity = "idle";
    error = msg;
    emitDrive();
    return { ok: false, message: msg };
  }
  return syncDrive({ manual: true });
}

export async function disconnectDrive(): Promise<DriveResult> {
  if (activity !== "idle") return { ok: false, message: "Tunggu proses lain selesai." };
  activity = "disconnecting";
  error = "";
  emitDrive();
  try {
    const token = await getAccessToken({ prompt: false }).catch(() => "");
    if (token) {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST" }).catch(() => {});
    }
  } finally {
    clearAccessToken();
    conn = null;
    saveConn(null);
    activity = "idle";
    emitDrive();
  }
  return { ok: true, message: "Google Drive diputuskan." };
}

// ------------------------------------------------------------------- auto sync

let autoStarted = false;
let pushTimer: number | null = null;

function scheduleSync(delay = 4000) {
  if (pushTimer !== null) window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    if (conn?.email) void syncDrive({ manual: false });
  }, delay);
}

export function initDriveAutoSync(): () => void {
  if (autoStarted) return () => {};
  autoStarted = true;
  const off = onStoreChange(() => {
    if (conn?.email && activity === "idle") scheduleSync();
  });
  if (conn?.email) void syncDrive({ manual: false });
  return () => {
    off();
    autoStarted = false;
    if (pushTimer !== null) {
      window.clearTimeout(pushTimer);
      pushTimer = null;
    }
  };
}
