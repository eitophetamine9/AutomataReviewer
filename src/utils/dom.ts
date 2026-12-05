export function escapeHtml(str: unknown): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function insertAtCursor(elId: string, text: string): void {
  const el = document.getElementById(elId) as HTMLTextAreaElement | HTMLInputElement | null;
  if (!el) return;
  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? 0;
  el.value = el.value.slice(0, start) + text + el.value.slice(end);
  el.focus();
  el.selectionStart = el.selectionEnd = start + text.length;
}

export function appendLine(elId: string, text: string): void {
  const el = document.getElementById(elId) as HTMLTextAreaElement | null;
  if (!el) return;
  el.value = el.value.trim() ? `${el.value.trimEnd()}\n${text}` : text;
  el.focus();
}

let toastTimer: number | undefined;
export function showToast(msg: string): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.add('hidden'), 2800);
}
