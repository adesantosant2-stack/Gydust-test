import { Capacitor, registerPlugin } from "@capacitor/core";

type AuthorizeResult = { accessToken: string };

interface GoogleDriveAuthPlugin {
  authorize(options: { prompt: boolean }): Promise<AuthorizeResult>;
}

const nativePlugin = registerPlugin<GoogleDriveAuthPlugin>("GoogleDriveAuth");
// Google access tokens last about 1 hour; refresh a little earlier.
const TOKEN_TTL = 50 * 60 * 1000;

let cached: { value: string; expiresAt: number } | null = null;

export function isDriveSupported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export function clearAccessToken() {
  cached = null;
}

export class ConsentRequiredError extends Error {
  code = "CONSENT_REQUIRED";
  constructor() {
    super("Izin Google perlu diperbarui.");
    this.name = "ConsentRequiredError";
  }
}

/**
 * Returns a Drive access token from Google Play services (AuthorizationClient).
 * With prompt=false the native side never opens the consent screen.
 */
export async function getAccessToken(opts: { prompt?: boolean; force?: boolean } = {}): Promise<string> {
  const prompt = opts.prompt !== false;
  if (!opts.force && cached && Date.now() < cached.expiresAt) return cached.value;
  if (!isDriveSupported()) throw new Error("Google Drive hanya tersedia di aplikasi Android.");
  try {
    const res = await nativePlugin.authorize({ prompt });
    if (!res?.accessToken) throw new Error("Google tidak memberi token akses.");
    cached = { value: res.accessToken, expiresAt: Date.now() + TOKEN_TTL };
    return res.accessToken;
  } catch (e) {
    const code = (e as { code?: string } | null)?.code;
    if (code === "CONSENT_REQUIRED") throw new ConsentRequiredError();
    throw e;
  }
}
