// Enregistrement / partage de fichiers : navigateur, Electron (Windows) et Android (Capacitor).

const toB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };

export async function saveFile(name, data, mime = 'application/octet-stream') {
  const u8 = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const cap = window.Capacitor;
  const native = cap && cap.isNativePlatform && cap.isNativePlatform();
  const plugin = (n) => (native ? (cap.Plugins && cap.Plugins[n]) || (cap.registerPlugin && cap.registerPlugin(n)) : null);
  const FS = plugin('Filesystem'), SH = plugin('Share');
  if (FS) {
    try {
      const res = await FS.writeFile({ path: name, data: toB64(u8), directory: 'CACHE' });
      if (SH) { await SH.share({ title: name, url: res.uri, dialogTitle: 'Enregistrer ou partager' }); return 'shared'; }
      return 'saved';
    } catch (e) { if (/cancel/i.test(String(e && (e.message || e)))) return 'cancelled'; /* sinon repli navigateur */ }
  }
  const blob = new Blob([u8], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

export const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'fichier';
