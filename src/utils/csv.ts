export function csvDownloadUrl(rows: readonly (readonly (string | number | null)[])[]) {
  const csv = rows.map((row) => row.map((value) => {
    const text = value == null ? "" : String(value);
    const safe = typeof value === "string" && /^(?:[\t\r\n]|\s*[=+\-@])/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");
  return "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
}
