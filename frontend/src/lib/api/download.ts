import { request, type RequestOptions } from "./client";

/** Filename from `Content-Disposition`, e.g. `attachment; filename="x.csv"`. */
export function filenameFrom(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star) return decodeURIComponent(star[1]);
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain?.[1] ?? fallback;
}

/** Authenticated file download (CSV endpoints need the Bearer header, so no <a href>). */
export async function downloadFile(
  path: string,
  fallbackName: string,
  query?: RequestOptions["query"],
): Promise<void> {
  const res = await request(path, { query });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filenameFrom(
    res.headers.get("Content-Disposition"),
    fallbackName,
  );
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
