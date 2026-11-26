import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import QRCode from 'qrcode';

// Fills %name% tokens in index.html from releases.json at build time, so download links,
// sizes and checksums work without JavaScript and are never hand-edited in the HTML.
// A download whose url is still null renders as a "pending" link to #download.

const RELEASES = new URL('./releases.json', import.meta.url);

function mb(bytes) {
  return bytes ? `${(bytes / 1_000_000).toFixed(1)} MB` : null;
}

async function qrSvg(text) {
  return QRCode.toString(text, {
    type: 'svg',
    margin: 0,
    errorCorrectionLevel: 'M',
    color: { dark: '#0F172A', light: '#FFFFFF' },
  });
}

function link(asset) {
  return asset?.url
    ? `href="${asset.url}" download`
    : 'href="#download" data-pending';
}

function checksum(asset) {
  return asset?.sha256 ? `<code>${asset.sha256}</code>` : 'Published with the release.';
}

async function tokens() {
  const r = JSON.parse(readFileSync(RELEASES, 'utf8'));
  const exe = r.windows.exe;
  const msi = r.windows.msi;
  const apk = r.android.apk;
  const androidUrl = r.android.playUrl ?? apk.url;
  const pending = !exe.url || !androidUrl;

  return {
    version: r.version,
    win_link: link(exe),
    win_meta: ['Installer', mb(exe.bytes)].filter(Boolean).join(' · '),
    win_file: exe.file,
    win_sha: checksum(exe),
    msi_link: link(msi),
    android_link: androidUrl ? `href="${androidUrl}"` : 'href="#download" data-pending',
    android_meta: r.android.playUrl ? 'Google Play' : ['APK', mb(apk.bytes)].filter(Boolean).join(' · '),
    apk_link: link(apk),
    apk_sha: checksum(apk),
    android_qr: androidUrl
      ? await qrSvg(androidUrl)
      : '<span class="qr-pending">QR appears when the Android build is published</span>',
    android_qr_caption: androidUrl
      ? "On your computer? Scan this with your phone's camera to download TOVI there."
      : 'On your computer? Once the Android build is out, you can scan a code here to get it on your phone.',
    // Decorative: the shape of a real pairing code, for the "Pair once" illustration.
    pairing_qr: await qrSvg('tovi://pair/AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKissLS4vMDE'),
    pending_class: pending ? '' : 'hidden',
    release_notes: r.releaseNotesUrl ? `<a href="${r.releaseNotesUrl}">Release notes</a>` : '',
    source_link: r.sourceUrl ? `<a href="${r.sourceUrl}">Source code</a>` : '',
  };
}

export default defineConfig({
  // three.js is lazy-loaded after first paint (~128 kB gzipped); the page itself is ~10 kB.
  build: { chunkSizeWarningLimit: 600 },
  plugins: [
    {
      name: 'tovi-releases',
      async transformIndexHtml(html) {
        const t = await tokens();
        return html.replace(/%([a-z_]+)%/g, (m, k) => (k in t ? t[k] : m));
      },
      configureServer(server) {
        server.watcher.add(RELEASES.pathname.replace(/^\/([A-Za-z]:)/, '$1'));
        server.watcher.on('change', (f) => {
          if (f.endsWith('releases.json')) server.ws.send({ type: 'full-reload' });
        });
      },
    },
  ],
});
