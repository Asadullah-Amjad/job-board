export function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}
// Sirf isi website ke andar ka path. "//x" aur "/\x" ko browser doosri website samajhta hai.
export function safeNext(next: string) {
  return /^\/(?![\\/])[^\\\x00-\x1f]*$/.test(next) ? next : "";
}

export function withNext(path: string, next: string) {
  const safe = safeNext(next);
  return safe ? `${path}${path.includes("?") ? "&" : "?"}next=${encodeURIComponent(safe)}` : path;
}

// Login ke baad: jis page se aaya tha wahin, warna apna dashboard.
export function afterLogin(role: string | undefined, next: string) {
  // Auth pages par wapas bhejne se redirect loop ban jata.
  const safe = /^\/(login|register|verify-email)\b/.test(next) ? "" : safeNext(next);
  if (role === "admin") return !safe || safe.startsWith("/dashboard") ? "/admin" : safe;
  return !safe || safe.startsWith("/admin") ? "/dashboard" : safe;
}
