// Guardar archivos y copiar texto en navegador, escritorio (Electron) y vista previa de Claude.
type Claude = { use?: (n: string) => Promise<{ save: (o: { filename: string; data: Blob }) => Promise<unknown> } | null> };
const claude = (globalThis as { claude?: Claude }).claude;
let slot: ReturnType<NonNullable<Claude['use']>> | null = null;
try {
  slot = claude?.use?.('downloads') ?? null;
} catch {}

export async function saveFile(filename: string, data: string, type: string): Promise<boolean> {
  const blob = new Blob([data], { type });
  if (slot) {
    try {
      const d = await slot;
      if (!d) return false;
      await d.save({ filename, data: blob });
      return true;
    } catch {
      return false;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

export async function copyText(s: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch {
    return false;
  }
}
