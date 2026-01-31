import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Probe a list of candidate URLs (favicon ping) and return the first reachable URL or null.
 * - Works well for localhost development where the other app may be on different ports.
 */
export async function probeFirstReachable(
  candidates: Array<string | undefined>,
  timeout = 1300,
  opts?: { excludeOrigins?: string[] }
): Promise<string | null> {
  const uniq = Array.from(new Set((candidates || []).filter(Boolean))) as string[];
  const normalize = (raw: string) => {
    let s = raw.trim();
    if (/^\d+$/.test(s)) s = `http://localhost:${s}`;
    if (!/^https?:\/\//.test(s)) {
      if (/^localhost|^127\.|^\[::1\]/.test(s) || /^\d+\./.test(s) || /^\w+\./.test(s)) {
        s = `http://${s}`;
      } else {
        s = `http://${s}`;
      }
    }
    return s.replace(/\/$/, '');
  };

  const excludes = (opts?.excludeOrigins || []).map(e => e?.replace(/\/$/, ''));
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin.replace(/\/$/, '') : null;
  if (currentOrigin) excludes.push(currentOrigin);

  const tryIframe = (url: string, timeoutMs: number) => new Promise<boolean>((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) { settled = true; cleanup(); resolve(false); }
    }, timeoutMs);
    function cleanup() {
      try { iframe.remove(); } catch (e) {}
      clearTimeout(timer);
    }
    iframe.onload = () => {
      if (!settled) { settled = true; cleanup(); resolve(true); }
    };
    iframe.onerror = () => {
      if (!settled) { settled = true; cleanup(); resolve(false); }
    };
    iframe.src = url;
    document.body.appendChild(iframe);
  });

  for (const raw of uniq) {
    try {
      const url = normalize(raw);
      if (excludes.includes(url)) continue;
      const pingUrl = `${url}/favicon.ico`;
      const ok = await new Promise<boolean>((resolve) => {
        const img = new Image();
        const timer = setTimeout(() => { img.src = ''; resolve(false); }, timeout);
        img.onload = () => { clearTimeout(timer); resolve(true); };
        img.onerror = () => { clearTimeout(timer); resolve(false); };
        img.src = pingUrl;
      });
      if (ok) return url;
      // best-effort fetch fallback (no-cors) — may be opaque but useful on some setups
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), timeout);
        await fetch(url, { mode: 'no-cors', signal: controller.signal });
        clearTimeout(t);
        return url;
      } catch (err) {
        // continue to iframe fallback
      }

      // iframe fallback
      try {
        const iframeOk = await tryIframe(url, timeout);
        if (iframeOk) return url;
      } catch (e) {
        // ignore
      }
    } catch (err) {
      // ignore and continue
    }
  }
  return null;
}
