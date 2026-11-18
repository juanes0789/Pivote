/** Descarga un Blob como archivo. La URL se libera después: si se libera de inmediato,
 * Safari y Firefox pueden cancelar la descarga. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a as unknown as Node);
  a.click();
  document.body.removeChild(a as unknown as Node);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
