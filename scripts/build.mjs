import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import config from '../site.config.mjs';
import { privacy, terms } from '../content/legal.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const configured = Boolean(config.publisher.trim() && config.contactEmail.trim());
const publisherNotice = config.contactEmail.trim()
  ? '<aside class="draft-notice"><strong>Nama penerbit masih perlu dilengkapi.</strong> Kontak dukungan, pertanyaan privasi, dan laporan konten tersedia melalui email pada bagian kontak.</aside>'
  : '<aside class="draft-notice"><strong>Identitas penerbit dan kontak sedang disiapkan.</strong> Dokumen ini sudah menjelaskan perilaku aplikasi saat ini. Informasi penerbit dan jalur pertanyaan akan dilengkapi sebelum publikasi resmi.</aside>';
if (config.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.contactEmail)) throw Error('Periksa contactEmail di site.config.mjs.');
for (const key of ['siteUrl', 'storeUrl']) if (config[key]) {
  const url = new URL(config[key]);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw Error(`Periksa ${key}.`);
}

const paths = {
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  spark: '<path d="m12 3 2.7 6.3L21 12l-6.3 2.7L12 21l-2.7-6.3L3 12l6.3-2.7Z"/>',
  crop: '<path d="M7 3v14h14M3 7h14v14"/>',
  pen: '<path d="m15 4 5 5-11 11H4v-5Zm-2 2 5 5"/>',
  play: '<path d="m9 5 10 7-10 7Z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  layers: '<path d="m12 3 10 6-10 6L2 9Zm-9 12 9 5 9-5M3 12l9 5 9-5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.spark}</svg>`;
const brand = (light = false) => `<a class="brand${light ? ' brand-light' : ''}" href="index.html" aria-label="VoiceSticker, halaman utama"><img src="assets/logo.png" width="38" height="38" alt=""><span>VoiceSticker<span class="brand-dot">.</span></span></a>`;
function header(active = '') {
  return `<a class="skip-link" href="#main">Lewati ke konten</a><header class="site-header"><div class="container header-inner">${brand()}<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-menu-toggle aria-label="Buka navigasi"><span></span><span></span></button><nav id="site-nav" data-menu aria-label="Navigasi utama"><a href="index.html#fitur">Kenali VoiceSticker</a><a href="index.html#galeri">Galeri</a><a href="privacy.html"${active === 'privacy' ? ' aria-current="page"' : ''}>Privasi</a><a class="nav-button" href="${config.storeUrl ? esc(config.storeUrl) : 'index.html#cara-pakai'}">${config.storeUrl ? 'Buka Google Play' : 'Mulai dari sini'} ${icon('arrow')}</a></nav></div></header>`;
}
function footer() {
  return `<footer class="site-footer"><div class="container footer-top"><div>${brand()}<p>Ekspresi kecil, cerita kamu.</p></div><nav aria-label="Navigasi footer"><a href="index.html">Halaman utama</a><a href="privacy.html">Privacy Policy</a><a href="terms.html">Terms of Service</a><a href="index.html#kontak">Kontak</a></nav></div><div class="container footer-bottom"><span>© ${new Date().getFullYear()} VoiceSticker${config.publisher ? ` · ${esc(config.publisher)}` : ''}</span><span>Dibuat untuk ekspresi sehari-hari.</span></div></footer>`;
}
const head = (title, description, path = '', extra = '') => `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f8f8f0"><meta name="color-scheme" content="light"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website">${config.siteUrl ? `<link rel="canonical" href="${esc(new URL(path, config.siteUrl.endsWith('/') ? config.siteUrl : config.siteUrl + '/'))}"><meta property="og:image" content="${esc(new URL('assets/store/feature-graphic.png', config.siteUrl.endsWith('/') ? config.siteUrl : config.siteUrl + '/'))}">` : ''}<link rel="icon" type="image/png" href="assets/logo.png"><link rel="stylesheet" href="assets/styles.css">${extra}<script src="assets/app.js" defer></script></head>`;
const screenBranding=JSON.parse(await readFile(new URL('../assets/brand/screen-branding.json',import.meta.url),'utf8'));
const logoData='data:image/png;base64,'+(await readFile(new URL('../assets/logo.png',import.meta.url))).toString('base64');
function brandOverlay(file) {
  const screen=screenBranding[file];if(!screen)return '';
  const marks=screen.matches.map(m=>{
    let text=m.text.replace(/stickerio/gi,'VoiceSticker');
    const home=file==='listing-01.jpg'||file==='home-light.png';
    const channel=file==='listing-07.jpg';
    const bg=home?'#f8faf8':channel?'#121a1d':'#19251e';
    const color=home?'#222b25':channel?'#e8edef':m.text.startsWith('Channel')?'#87cca9':'#e8edef';
    const size=home?m.height*1.08:m.height*1.08;
    const x=channel?screen.width/2:m.x;
    const width=home?m.width*1.65:m.width*1.28;
    return `<rect x="${channel?screen.width/2-width/2:m.x-5}" y="${m.y-6}" width="${width+10}" height="${m.height+14}" fill="${bg}"/><text x="${x}" y="${m.y+m.height*.93}" font-family="Arial,sans-serif" font-size="${size}" font-weight="${home?700:500}" fill="${color}"${channel?' text-anchor="middle"':''}>${esc(text)}</text>`;
  }).join('');
  let logo='';
  if(file==='listing-01.jpg')logo=`<rect x="694" y="309" width="264" height="264" rx="65" fill="#296c53"/><image href="${logoData}" x="694" y="309" width="264" height="264"/>`;
  if(file==='home-light.png')logo=`<rect x="241" y="115" width="104" height="104" rx="25" fill="#296c53"/><image href="${logoData}" x="241" y="115" width="104" height="104"/>`;
  return `<svg class="screen-rebrand" viewBox="0 0 ${screen.width} ${screen.height}" aria-hidden="true">${marks}${logo}</svg>`;
}
const phone = (file, alt, cls = '') => {
  const supplied=file.startsWith('listing-');
  const source=file.includes('.') ? file : `${file}.png`;
  // Keep the existing phone geometry while fitting the complete supplied screenshot inside it.
  const fit=supplied ? ` style="aspect-ratio:393/851;object-fit:contain;background:${file==='listing-01.jpg' || file==='listing-05.jpg' ? '#f8faf8' : '#101712'}"` : '';
  return `<div class="phone ${cls}"><span class="phone-camera" aria-hidden="true"></span><div class="phone-screen"><img src="assets/screens/${source}" width="393" height="851" alt="${esc(alt)}" decoding="async"${fit}>${brandOverlay(source)}</div><span class="phone-bar" aria-hidden="true"></span></div>`;
};
const art = (name, cls = '', alt = '') => `<img class="art ${cls}" src="assets/art/${name}.svg" alt="${esc(alt)}" width="220" height="220"${alt ? '' : ' aria-hidden="true"'}>`;
const storeShots = [
  { id: '01-sound', title: 'Bukan cuma gerak.\nSekarang bersuara.', subtitle: 'Pilih audio, potong, lalu pratinjau hasilnya.', file: 'listing-06.jpg', tone: 'cream', label: 'Tambahkan suara', art: 'sound' },
  { id: '02-channel', title: 'Ambil stikermu.\nBawa ke obrolan.', subtitle: 'Dari channel, simpan stiker bersuara di WhatsApp.', file: 'listing-07.jpg', tone: 'forest', label: 'Ambil dari channel', art: 'sound' },
  { id: '03-create', title: 'Dari galeri,\njadi ekspresi.', subtitle: 'Foto, GIF, atau video. Mulai dari milikmu.', file: 'listing-01.jpg', tone: 'sage', label: 'Buat stiker', art: 'hello' },
  { id: '04-editor', title: 'Sentuhan kecil.\nGayamu banget.', subtitle: 'Crop, teks, dan coretan dalam satu editor.', file: 'listing-02.jpg', tone: 'cream', label: 'Edit sesukamu', art: 'spark' },
  { id: '05-erase', title: 'Lebih dekat.\nLebih presisi.', subtitle: 'Zoom dan penghapus manual yang mudah dilihat.', file: 'listing-03.jpg', tone: 'peach', label: 'Rapikan detail', art: 'cat' },
  { id: '06-animated', title: 'Biar stikermu\nikut bergerak.', subtitle: 'Ubah GIF atau video jadi stiker bergerak.', file: 'listing-04.jpg', tone: 'forest', label: 'Tambahkan gerakan', art: 'spark' },
  { id: '07-share', title: 'Simpan sendiri.\nAtau bagi cerita.', subtitle: 'Paket privat, atau publik saat kamu siap.', file: 'listing-05.jpg', tone: 'sage', label: 'Bagikan pilihanmu', art: 'hello' },
];

const contact = () => `<section id="kontak" class="contact-section container"><div><span class="eyebrow">TETAP TERHUBUNG</span><h2>Ada yang ingin<br>kamu tanyakan?</h2></div><div class="contact-card">${icon('pen')}<h3>${config.publisher ? esc(config.publisher) : 'Kontak penerbit'}</h3><p>${config.contactEmail ? 'Untuk pertanyaan aplikasi, privasi, atau konten yang dibagikan.' : 'Informasi penerbit dan kontak publik akan ditambahkan di sini.'}</p>${config.contactEmail ? `<a class="text-link" href="mailto:${esc(config.contactEmail)}">${esc(config.contactEmail)} ${icon('arrow')}</a>` : '<span class="contact-pending">Belum tersedia</span>'}</div></section>`;

const home = `${head('VoiceSticker — Obrolanmu. Gaya kamu.', 'Buat stiker WhatsApp dari foto, GIF, dan video. Edit dengan nyaman, simpan privat, atau bagikan paket pilihanmu.')}<body>${header()}<main id="main">
<section class="hero container"><div class="hero-copy"><span class="eyebrow"><span class="little-star">✳</span> RUANG KECIL UNTUK EKSPRESIMU</span><h1>Obrolanmu.<br><span class="underlined">Gaya kamu.<img src="assets/art/swoosh.svg" alt="" aria-hidden="true" width="420" height="40"></span></h1><p>Foto lucu, GIF favorit, atau video singkat.<br>Jadikan stiker yang terasa <strong>kamu banget.</strong></p><div class="hero-actions"><a class="button button-primary" href="${config.storeUrl ? esc(config.storeUrl) : '#fitur'}">${config.storeUrl ? 'Buka Google Play' : 'Kenali VoiceSticker'} ${icon('arrow')}</a><a class="text-link" href="#galeri">Intip aplikasinya <span aria-hidden="true">↗</span></a></div><div class="hero-note">${icon('check')} Untuk Android <span>·</span> Tanpa perlu login</div></div>
<div class="hero-art"><div class="hero-orbit" aria-hidden="true"></div><span class="hero-doodle" aria-hidden="true">✧</span>${phone('editor', 'Editor VoiceSticker dengan kanvas transparan, stiker senyum, dan alat edit', 'hero-phone')}${art('hello', 'float-hello')}${art('cat', 'float-cat')}${art('spark', 'float-spark')}<div class="floating-note">dari momen biasa,<br><strong>jadi reaksi luar biasa.</strong><svg viewBox="0 0 100 55" aria-hidden="true"><path d="M5 8Q65 0 88 43m-18-5 19 7 3-20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></div></div></section>
<div class="promise-strip"><div class="container"><span>${icon('spark')} Foto, GIF & video</span><span>${icon('pen')} Satu editor yang nyaman</span><span>${icon('lock')} Privat sejak awal</span><span>${icon('layers')} Siap dibawa ke WhatsApp</span></div></div>
<section class="section container" id="fitur"><div class="section-heading"><div><span class="eyebrow">KREASI TANPA RIBET</span><h2>Cukup simpel.<br>Tetap banyak kemungkinan.</h2></div><p>Alat yang kamu butuhkan,<br>tanpa bikin prosesnya terasa panjang.</p></div><div class="feature-grid"><article class="feature-card feature-editor"><div class="feature-copy"><span class="feature-icon">${icon('pen')}</span><h3>Sedikit edit,<br>banyak karakter.</h3><p>Atur posisi, crop, tambah teks, atau coret sesukamu. Semua terasa akrab dalam satu editor.</p></div><div class="editor-vignette" aria-hidden="true"><div class="mini-tools"><span>${icon('crop')}</span><span>${icon('pen')}</span><span>Aa</span><span>${icon('layers')}</span></div>${art('cat', 'vignette-cat')}<span class="selection-box"></span><span class="sticker-word">mood hari ini</span></div></article><article class="feature-card feature-motion"><span class="feature-icon">${icon('play')}</span><h3>Ekspresi yang<br>ikut bergerak.</h3><p>Pilih GIF atau video. Tambah teks dan coretan, lalu simpan jadi stiker bergerak.</p><div class="motion-art" aria-hidden="true">${art('spark', 'motion-ghost')}${art('spark', 'motion-main')}<span class="play-chip">${icon('play')} GIF + VIDEO</span></div></article><article class="feature-card feature-private"><span class="feature-icon">${icon('lock')}</span><h3>Punya kamu.<br>Pilihanmu juga.</h3><p>Paket baru tersimpan privat di perangkat. Publikasikan hanya saat kamu ingin orang lain ikut memakainya.</p><div class="privacy-choice" aria-hidden="true"><span>${icon('lock')} Privat <b>✓</b></span><span>${icon('layers')} Publik <i>Pilihanmu</i></span></div></article></div></section>
<section class="how-section" id="cara-pakai"><div class="container"><div class="section-heading"><div><span class="eyebrow">DARI IDE KE OBROLAN</span><h2>Tiga langkah.<br>Lalu, kirim reaksimu.</h2></div>${art('hello', 'how-sticker')}</div><ol class="steps"><li><span class="step-number">01</span><h3>Pilih momenmu</h3><p>Ambil foto, GIF, atau video dari galeri. Cukup satu tombol untuk mulai.</p></li><li><span class="step-number">02</span><h3>Beri sentuhanmu</h3><p>Rapikan potongan, tambah kata, atau gambar sesuatu. Buat terasa lebih personal.</p></li><li><span class="step-number">03</span><h3>Bawa ke obrolan</h3><p>Simpan dalam paket, lalu tambahkan ke WhatsApp ketika paketmu siap.</p></li></ol></div></section>
<section class="section faq-section container"><div><span class="eyebrow">SEBELUM MULAI</span><h2>Hal kecil yang<br>perlu kamu tahu.</h2><p>Privat, publik, dan semua pilihan di antaranya.</p></div><div class="faq-list"><details><summary>Harus login untuk membuat stiker?<span aria-hidden="true">+</span></summary><p>Tidak. Mengedit dan menyimpan paket privat dilakukan di perangkat. Fitur publik memakai identitas instalasi otomatis, tanpa akun login.</p></details><details><summary>Apakah fotoku langsung diunggah?<span aria-hidden="true">+</span></summary><p>Tidak. Paket baru bersifat privat. Konten baru dikirim ke layanan VoiceSticker ketika kamu memilih untuk memublikasikannya. Hapus latar otomatis memakai ML Kit; praktik SDK dijelaskan di <a href="privacy.html#layanan">Privacy Policy</a>.</p></details><details><summary>Bisa membuat stiker bergerak?<span aria-hidden="true">+</span></summary><p>Bisa. Impor GIF atau video, pilih durasinya, lalu tambahkan teks atau coretan melalui editor yang sama. Untuk stiker bersuara, pilih audio di menu Suara, lalu ambil hasilnya melalui channel setelah menyetujui publikasi.</p></details><details><summary>Kalau aplikasinya dihapus, apa yang terjadi?<span aria-hidden="true">+</span></summary><p>Koleksi lokal dan identitas instalasi dapat hilang. Akses pengelolaan paket publik lama tidak dapat dipulihkan otomatis. Simpan salinan media penting sebelum menghapus data atau mencopot aplikasi.</p></details></div></section>
<section class="gallery-section" id="galeri"><div class="container"><div class="section-heading"><div><span class="eyebrow">LIHAT LEBIH DEKAT</span><h2>Ruang kreatifmu,<br>dalam beberapa layar.</h2></div><p>Dari kanvas pertama sampai paket siap dibagikan.<br>Ketuk gambar untuk melihat lebih besar.</p></div><div class="store-gallery">${storeShots.map((s, i) => `<figure class="gallery-card"><button data-preview="assets/store/${s.id}.png" data-title="${esc(s.label)}" aria-label="Perbesar mockup ${esc(s.label)}"><img src="assets/store/${s.id}.png" alt="${esc(s.title.replace('\n', ' '))} — tampilan ${esc(s.label.toLowerCase())} di VoiceSticker" width="1080" height="1920" loading="lazy"></button><figcaption><span><small>0${i + 1}</small> ${esc(s.label)}</span><a href="assets/store/${s.id}.png" download aria-label="Unduh PNG ${esc(s.label)}">${icon('download')}</a></figcaption></figure>`).join('')}</div><div class="gallery-foot"><span>Mockup dari tangkapan UI aplikasi dengan identitas VoiceSticker.</span><a href="mockups.html" class="text-link">Lihat lembar desain ${icon('arrow')}</a></div></div></section>
${contact()}<section class="closing container"><span class="eyebrow">SEKECIL STIKER. SEPERSONAL KAMU.</span><h2>Selalu ada cara<br>lain untuk bilang <em>halo.</em></h2>${art('spark', 'closing-spark')}<a class="button button-cream" href="${config.storeUrl ? esc(config.storeUrl) : '#galeri'}">${config.storeUrl ? 'Buka Google Play' : 'Lihat VoiceSticker lebih dekat'} ${icon('arrow')}</a>${!config.storeUrl ? '<p class="release-note">Aplikasi Android · tautan unduhan akan ditambahkan.</p>' : ''}</section>
</main>${footer()}<dialog id="image-viewer" aria-labelledby="viewer-title"><div class="viewer-toolbar"><h2 id="viewer-title">Pratinjau</h2><div><a class="viewer-download" data-download download>Unduh PNG ${icon('download')}</a><button class="close-viewer" type="button" data-close aria-label="Tutup pratinjau">×</button></div></div><img class="viewer-image" alt=""></dialog></body></html>`;

function policyPage(kind, title, intro, sections) {
  const content = sections.map(([id, heading, ...paragraphs], i) => `<section id="${id}" class="legal-section"><div class="legal-number">${String(i + 1).padStart(2, '0')}</div><div><h2>${heading}</h2>${paragraphs.map(p => `<p>${p}</p>`).join('')}</div></section>`).join('');
  return `${head(`${title} — VoiceSticker`, intro, `${kind}/`, !configured ? '<meta name="robots" content="noindex">' : '')}<body>${header(kind)}<main id="main" class="legal-main container"><a href="index.html" class="back-link">← Kembali ke VoiceSticker</a><header class="legal-header"><span class="eyebrow">${kind === 'privacy' ? 'DATA & PILIHANMU' : 'PENGGUNAAN & KONTENMU'}</span><h1>${title}</h1><p>${intro}</p><div class="legal-meta"><span>Diperbarui ${esc(config.updated)}</span><span>Versi ${esc(config.policyVersion)}</span></div></header>${!configured ? publisherNotice : ''}<div class="legal-layout"><aside class="legal-sidebar"><nav aria-label="Daftar isi"><p>DI HALAMAN INI</p>${sections.map(([id, heading], i) => `<a href="#${id}"><span>${String(i + 1).padStart(2, '0')}</span>${heading}</a>`).join('')}<a href="#kontak-kebijakan"><span>↗</span>Kontak penerbit</a></nav></aside><article class="legal-content">${content}<section class="policy-contact" id="kontak-kebijakan">${icon('pen')}<h2>Kontak penerbit</h2><p><strong>Penerbit:</strong> ${config.publisher ? esc(config.publisher) : 'Belum diisi oleh penerbit'}</p><p><strong>Email:</strong> ${config.contactEmail ? `<a href="mailto:${esc(config.contactEmail)}">${esc(config.contactEmail)}</a>` : 'Belum diisi oleh penerbit'}</p><p>${config.contactEmail ? 'Hubungi kontak ini untuk pertanyaan privasi, penggunaan aplikasi, atau laporan konten. Jangan mengirim kunci rahasia instalasi.' : 'Alamat kontak akan ditambahkan di halaman ini sebelum layanan dipublikasikan secara resmi. Tidak ada alamat email sementara atau formulir yang menerima data pada halaman ini.'}</p></section><a class="legal-switch" href="${kind === 'privacy' ? 'terms' : 'privacy'}.html">Baca ${kind === 'privacy' ? 'Terms of Service' : 'Privacy Policy'} ${icon('arrow')}</a></article></div></main>${footer()}</body></html>`;
}
const poster = s => `<article id="${s.id}" class="store-poster ${s.tone}" data-export="${s.id}" data-width="1080" data-height="1920"><div class="poster-brand">${brand(s.tone === 'forest')}<span>STICKER MAKER</span></div><h2>${s.title.replace('\n', '<br>')}</h2><p>${s.subtitle}</p><div class="poster-orbit"></div>${phone(s.file, `Tangkapan UI ${s.label}`)}${art(s.art, 'poster-sticker')}<span class="poster-index">${String(storeShots.indexOf(s) + 1).padStart(2, '0')} / ${String(storeShots.length).padStart(2, '0')}</span></article>`;
const mockups = `${head('Lembar mockup — VoiceSticker', 'Sumber HTML dan SVG untuk gambar presentasi VoiceSticker.', 'mockups/')}<body class="mockup-page">${header()}<main id="main"><div class="container mockup-intro"><span class="eyebrow">LEMBAR DESAIN</span><h1>Ekspresi, dalam bingkai.</h1><p>${storeShots.length} gambar potret 1080 × 1920, satu feature graphic 1024 × 500, dan ikon 512 × 512.<br>Desain memakai HTML, SVG orisinal, dan tangkapan UI aplikasi.</p><a class="text-link" href="index.html#galeri">← Kembali ke galeri</a></div><div class="mockup-grid">${storeShots.map(s => `<div class="poster-preview"><div class="poster-scale">${poster(s)}</div><a href="assets/store/${s.id}.png" download>${esc(s.label)} · Unduh PNG ${icon('download')}</a></div>`).join('')}</div><div class="container supplemental"><div class="feature-scale"><article id="feature-graphic" class="feature-graphic" data-export="feature-graphic" data-width="1024" data-height="500"><div class="feature-graphic-copy"><span>FOTO · GIF · VIDEO</span><h2>Bawa gayamu<br>ke setiap obrolan.</h2><p>VoiceSticker<span>.</span></p></div><div class="feature-graphic-art">${art('cat')}${art('hello')}${art('spark')}</div></article></div><a class="text-link" href="assets/store/feature-graphic.png" download>Unduh feature graphic ${icon('download')}</a><div id="store-icon" class="store-icon" data-export="store-icon" data-width="512" data-height="512"><img src="assets/logo.png" alt="Ikon VoiceSticker" width="512" height="512"></div><a class="text-link" href="assets/store/store-icon.png" download>Unduh ikon 512 × 512 ${icon('download')}</a></div></main>${footer()}</body></html>`;

// Relative paths also work when GitHub Pages hosts this repository at /stickerio/.
function renderPage(html, section = '') {
  const prefix = section ? '../' : '';
  return html.replace(/\b(href|src|data-preview)="([^"]*)"/g, (attribute, name, value) => {
    if (!value || value.startsWith('#') || /^(?:[a-z]+:|\/\/)/i.test(value)) return attribute;
    const clean = value.replace(/^index\.html(?=[#?]|$)/, './')
      .replace(/^(privacy|terms|mockups)\.html(?=[#?]|$)/, '$1/')
      .replace(/^\.\//, '');
    return `${name}="${prefix + clean || './'}"`;
  });
}
function legacyRedirect(section) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${section}/"><title>VoiceSticker</title><script>location.replace(${JSON.stringify(section + '/')}+location.search+location.hash)</script></head><body><p>Halaman berpindah ke <a href="${section}/">${section}/</a>.</p></body></html>`;
}
await Promise.all(['', 'privacy', 'terms', 'mockups'].map(section => mkdir(root + section, { recursive: true })));
await Promise.all([
  writeFile(root + 'index.html', renderPage(home)),
  writeFile(root + 'privacy/index.html', renderPage(policyPage('privacy', 'Privacy Policy', 'Bagaimana VoiceSticker menggunakan media, menyimpan koleksi, dan menangani paket yang kamu bagikan.', privacy), 'privacy')),
  writeFile(root + 'terms/index.html', renderPage(policyPage('terms', 'Terms of Service', 'Ketentuan sederhana untuk berkarya, membagikan paket, dan menggunakan layanan VoiceSticker.', terms), 'terms')),
  writeFile(root + 'mockups/index.html', renderPage(mockups, 'mockups')),
  ...['privacy', 'terms', 'mockups'].map(section => writeFile(root + section + '.html', legacyRedirect(section))),
  writeFile(root + 'assets/export-manifest.json', JSON.stringify([...storeShots.map(s => ({ id: s.id, width: 1080, height: 1920 })), { id: 'feature-graphic', width: 1024, height: 500 }, { id: 'store-icon', width: 512, height: 512 }], null, 2) + '\n'),
]);
console.log(`Built /, /privacy/, /terms/, /mockups/ with legacy redirects. Contact ${configured ? 'configured' : 'awaiting publisher input'}.`);
