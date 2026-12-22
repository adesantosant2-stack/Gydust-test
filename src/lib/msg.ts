export function msgOf(e: unknown, fallback = "Terjadi kesalahan. Coba lagi."): string {
  if (e instanceof Error && e.message) return e.message;
  if (typeof e === "string" && e) return e;
  return fallback;
}
