/* Hiztegia — arte bektoriala (SVG). Irudi guztiak hemen marrazten dira: ez dago emojirik. */
'use strict';

let _uid = 0;
const uid = p => (p || 'g') + (++_uid);

/* kolore laguntzailea: amt -1 (ilunago) … +1 (argiago) */
function shade(hex, amt) {
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/* ---------- UI ikonoak (24×24) ---------- */
const S = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  close: `<svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" ${S}/></svg>`,
  back: `<svg viewBox="0 0 24 24"><path d="M14.5 5.5L8 12l6.5 6.5" ${S}/></svg>`,
  sndOn: `<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11" ${S} stroke-width="2.2"/></svg>`,
  sndOff: `<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" ${S} stroke-width="2.2"/></svg>`,
  music: `<svg viewBox="0 0 24 24"><path d="M9 17.5V6.5l10-2v11" ${S} stroke-width="2.2"/><circle cx="6.5" cy="17.5" r="2.8" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.8" fill="currentColor"/></svg>`,
  book: `<svg viewBox="0 0 24 24"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13" ${S} stroke-width="2.2"/></svg>`,
  cards: `<svg viewBox="0 0 24 24"><rect x="3.5" y="6" width="11" height="14" rx="2.5" ${S} stroke-width="2.2" transform="rotate(-8 9 13)"/><rect x="9.5" y="4" width="11" height="14" rx="2.5" fill="currentColor" opacity=".35" transform="rotate(8 15 11)"/><rect x="9.5" y="4" width="11" height="14" rx="2.5" ${S} stroke-width="2.2" transform="rotate(8 15 11)"/></svg>`,
  play: `<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2z" fill="currentColor"/></svg>`,
  check: `<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" ${S} stroke-width="3"/></svg>`,
  cross: `<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" ${S} stroke-width="3"/></svg>`,
  bulb: `<svg viewBox="0 0 24 24"><path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.6h5v-.6c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.5z" ${S} stroke-width="2.2"/></svg>`,
  home: `<svg viewBox="0 0 24 24"><path d="M4 11l8-6.5 8 6.5M6.5 9.5V19h11V9.5" ${S} stroke-width="2.2"/></svg>`,
  again: `<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.1-5M19 4.5v4h-4" ${S} stroke-width="2.4"/></svg>`,
  search: `<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" ${S} stroke-width="2.4"/><path d="M15 15l5 5" ${S} stroke-width="2.4"/></svg>`,
  star: `<svg viewBox="0 0 24 24"><path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor"/></svg>`,
  layers: `<svg viewBox="0 0 24 24"><path d="M12 4l9 5-9 5-9-5zM3 14l9 5 9-5" ${S} stroke-width="2.2"/></svg>`,
  grad: `<svg viewBox="0 0 24 24"><path d="M2.5 9.5L12 5l9.5 4.5L12 14z" fill="currentColor"/><path d="M6.5 11.8v4c1.5 1.6 3.4 2.4 5.5 2.4s4-.8 5.5-2.4v-4M20.5 10v5" ${S} stroke-width="2"/></svg>`,
  swipe: `<svg viewBox="0 0 24 24"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" ${S} stroke-width="2.2"/></svg>`,
};

/* ---------- ARTE: pertsonaiak eta objektuak ---------- */
const ART = {
  /* arraina: ezkerrera begira; c1 goiko kolorea, c2 sabelekoa */
  fish(c1, c2, stripes) {
    const g = uid('fg'), cl = uid('fc'), dk = shade(c1, -.32);
    return `<svg class="fish-svg" viewBox="0 0 140 80">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c1, .12)}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
      <clipPath id="${cl}"><path d="M10 42C14 20 44 10 72 12c20 2 32 16 36 28-4 12-16 26-36 28-28 2-58-6-62-26z"/></clipPath></defs>
      <g class="ftail"><path d="M100 40c10-10 20-22 34-28-6 16-6 40 0 56-14-6-24-18-34-28z" fill="${dk}"/><path d="M106 40c8-6 14-13 22-18-3 10-3 26 0 36-8-5-14-12-22-18z" fill="${shade(c1, -.12)}"/></g>
      <path d="M50 15c6-12 26-14 40 2z" fill="${dk}"/>
      <path d="M10 42C14 20 44 10 72 12c20 2 32 16 36 28-4 12-16 26-36 28-28 2-58-6-62-26z" fill="url(#${g})"/>
      <g clip-path="url(#${cl})">${stripes ? `<path d="M50 8c-7 20-7 46 0 66M72 8c-6 20-6 46 0 66" stroke="#fff" stroke-width="7" opacity=".55" fill="none"/>` : `<ellipse cx="64" cy="22" rx="28" ry="6" fill="#fff" opacity=".28"/>`}
        <path d="M14 50c18 16 52 20 80 8-20 14-60 16-80-8z" fill="#fff" opacity=".22"/></g>
      <path d="M40 27c6 8 6 20 0 28" stroke="${dk}" stroke-width="2.5" fill="none" opacity=".45" stroke-linecap="round"/>
      <path d="M60 46c8 6 12 12 4 15-4-5-6-9-4-15z" fill="${dk}" opacity=".7"/>
      <circle cx="28" cy="36" r="8.5" fill="#fff"/><circle cx="26.5" cy="36.5" r="5" fill="#1d1640"/><circle cx="25" cy="34.5" r="1.8" fill="#fff"/>
      <path d="M11.5 46.5q4 2.5 8 .5" stroke="${dk}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    </svg>`;
  },

  balloon(c) {
    const g = uid('bg'), dk = shade(c, -.35);
    return `<svg class="bl-svg" viewBox="0 0 100 172">
      <defs><radialGradient id="${g}" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="${shade(c, .45)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${dk}"/></radialGradient></defs>
      <g class="bl-str"><path d="M50 117c-6 10 6 18 0 28s6 16 0 27" stroke="#ffffff" stroke-opacity=".75" stroke-width="1.6" fill="none"/></g>
      <path d="M50 4c28 0 46 22 46 48 0 30-24 52-44 58h-4C28 104 4 82 4 52 4 26 22 4 50 4z" fill="url(#${g})"/>
      <ellipse cx="31" cy="30" rx="8" ry="15" fill="#fff" opacity=".5" transform="rotate(-24 31 30)"/>
      <circle cx="24" cy="52" r="3" fill="#fff" opacity=".45"/>
      <path d="M44 110h12l-2.5 8h-7z" fill="${dk}"/>
    </svg>`;
  },

  pad(flower) {
    const g = uid('pg');
    return `<svg class="pad-svg" viewBox="0 0 120 100">
      <defs><radialGradient id="${g}" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#7ee081"/><stop offset=".7" stop-color="#36a852"/><stop offset="1" stop-color="#1f7a3a"/></radialGradient></defs>
      <ellipse cx="60" cy="56" rx="56" ry="42" fill="#0b3b52" opacity=".35"/>
      <path d="M60 50L78.5 8.7A54 44 0 1 1 50.6 6.7Z" fill="url(#${g})" stroke="#1d6b33" stroke-width="2"/>
      <g stroke="#1d6b33" stroke-width="1.6" opacity=".45" stroke-linecap="round">
        <path d="M60 50L14 38M60 50L10 62M60 50L32 88M60 50L70 93M60 50L104 76M60 50L112 46M60 50L98 16M60 50L30 12"/></g>
      <ellipse cx="44" cy="30" rx="18" ry="7" fill="#fff" opacity=".18" transform="rotate(-14 44 30)"/>
      ${flower ? `<g transform="translate(96 74)"><g fill="#ff9ec7">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-7" rx="4.5" ry="8" transform="rotate(${a})"/>`).join('')}</g><circle r="4" fill="#ffd34d"/></g>` : ''}
    </svg>`;
  },

  frog() {
    const g = uid('frg');
    return `<svg class="frog-svg" viewBox="0 0 120 104">
      <defs><radialGradient id="${g}" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#8fe36a"/><stop offset="1" stop-color="#3a9a32"/></radialGradient></defs>
      <ellipse cx="22" cy="84" rx="20" ry="13" fill="#2f7f2a"/><ellipse cx="98" cy="84" rx="20" ry="13" fill="#2f7f2a"/>
      <path d="M18 70c0-26 20-38 42-38s42 12 42 38c0 18-18 26-42 26S18 88 18 70z" fill="url(#${g})"/>
      <ellipse class="fr-throat" cx="60" cy="74" rx="26" ry="17" fill="#e8f7a8"/>
      <circle cx="38" cy="32" r="16" fill="url(#${g})"/><circle cx="82" cy="32" r="16" fill="url(#${g})"/>
      <circle cx="38" cy="31" r="11" fill="#fff"/><circle cx="82" cy="31" r="11" fill="#fff"/>
      <circle cx="39.5" cy="32" r="6" fill="#1d1640"/><circle cx="80.5" cy="32" r="6" fill="#1d1640"/>
      <circle cx="37.5" cy="29.5" r="2.2" fill="#fff"/><circle cx="78.5" cy="29.5" r="2.2" fill="#fff"/>
      <g class="fr-lid"><ellipse cx="38" cy="31" rx="12" ry="12" fill="#5cc24a"/><ellipse cx="82" cy="31" rx="12" ry="12" fill="#5cc24a"/></g>
      <path d="M42 56q18 12 36 0" stroke="#1f5c1c" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="34" cy="58" rx="6" ry="3.5" fill="#ff7aa2" opacity=".5"/><ellipse cx="86" cy="58" rx="6" ry="3.5" fill="#ff7aa2" opacity=".5"/>
      <g fill="#4caf3e"><ellipse cx="42" cy="95" rx="11" ry="6"/><ellipse cx="78" cy="95" rx="11" ry="6"/></g>
    </svg>`;
  },

  gift(c, r) {
    const g = uid('gg'), dk = shade(c, -.3), lt = shade(c, .18);
    return `<svg class="gift-svg" viewBox="0 0 120 124">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${lt}"/><stop offset=".65" stop-color="${c}"/><stop offset="1" stop-color="${dk}"/></linearGradient></defs>
      <ellipse cx="60" cy="116" rx="48" ry="7" fill="#000" opacity=".22"/>
      <rect x="15" y="52" width="90" height="62" rx="7" fill="url(#${g})"/>
      <g fill="#fff" opacity=".18"><circle cx="30" cy="68" r="4"/><circle cx="88" cy="96" r="4"/><circle cx="34" cy="100" r="3"/><circle cx="84" cy="66" r="3"/></g>
      <rect x="51" y="52" width="18" height="62" fill="${r}"/><rect x="51" y="52" width="6" height="62" fill="#fff" opacity=".25"/>
      <rect x="15" y="52" width="90" height="8" fill="#000" opacity=".12"/>
      <g class="lid">
        <path d="M60 38c-10-16-30-22-32-10-1 8 14 10 32 10z" fill="${r}"/><path d="M60 38c10-16 30-22 32-10 1 8-14 10-32 10z" fill="${shade(r, -.12)}"/>
        <rect x="9" y="36" width="102" height="22" rx="6" fill="${lt}"/><rect x="9" y="36" width="102" height="7" rx="4" fill="#fff" opacity=".22"/>
        <rect x="51" y="36" width="18" height="22" fill="${r}"/><circle cx="60" cy="38" r="6.5" fill="${shade(r, -.2)}"/>
      </g>
    </svg>`;
  },

  cloud(cls = '') {
    const g = uid('cg');
    return `<svg class="cloud-svg ${cls}" viewBox="0 0 200 90"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dfeaff"/></linearGradient></defs>
      <path d="M38 80c-20 0-30-16-18-28-6-18 14-30 30-22 6-20 38-26 52-8 10-14 40-12 46 8 22-4 38 16 26 34 10 8 4 16-8 16z" fill="url(#${g})"/></svg>`;
  },

  boat() {
    return `<svg class="boat-svg" viewBox="0 0 170 110">
      <path class="rod" d="M118 62L164 6" stroke="#6b4423" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M86 26v36" stroke="#6b4423" stroke-width="3.5"/><path d="M88 28l26 12-26 10z" fill="#ff5c7a"/>
      <path d="M8 60h152l-18 34c-2 4-6 6-10 6H36c-4 0-8-2-10-6z" fill="#c2552d"/>
      <path d="M8 60h152l-5 10H13z" fill="#fff" opacity=".9"/><path d="M20 82h128" stroke="#8f3a1c" stroke-width="3" opacity=".5"/>
      <circle cx="44" cy="76" r="4" fill="#ffd34d"/><circle cx="64" cy="76" r="4" fill="#ffd34d"/>
    </svg>`;
  },

  seabed() {
    return `<svg class="seabed-svg" viewBox="0 0 400 120" preserveAspectRatio="none">
      <path d="M0 60c40-20 80-6 120-14s90-24 140-6 100 2 140-8v88H0z" fill="#e8c98a"/>
      <path d="M0 80c50-14 90 0 150-8s110-18 170-4 60 4 80 0v52H0z" fill="#d9b06c"/>
      <g fill="#b98c4c" opacity=".55"><ellipse cx="60" cy="96" rx="10" ry="3"/><ellipse cx="210" cy="104" rx="14" ry="3"/><ellipse cx="330" cy="92" rx="8" ry="2.5"/></g>
      <path d="M300 74c4-10 18-10 22 0 6-4 14 2 10 10h-36c-6-4-2-12 4-10z" fill="#7d8aa6"/>
      <path d="M40 70c2-8 14-10 18-2 6-2 10 4 6 8H36c-4-2-2-6 4-6z" fill="#8f9bb5"/>
    </svg>`;
  },

  seaweed(c, h = 90) {
    return `<svg class="weed-svg" viewBox="0 0 40 ${h}" style="height:${h}px"><path d="M20 ${h}C8 ${h * .75} 30 ${h * .55} 18 ${h * .35}S26 ${h * .1} 20 0" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M20 ${h * .7}c8-4 12-10 10-16M18 ${h * .45}c-8-3-12-9-10-15" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`;
  },

  coral(c) {
    return `<svg class="coral-svg" viewBox="0 0 60 60"><g stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"><path d="M30 60V30M30 38c-8-4-12-12-12-20M30 32c8-4 12-12 10-22M18 20c-6-2-8-6-8-12M40 12c4-2 6-6 6-10"/></g></svg>`;
  },

  hills() {
    return `<svg class="hills-svg" viewBox="0 0 400 160" preserveAspectRatio="none">
      <path d="M0 80c60-40 120-50 180-20s120 10 220-30v130H0z" fill="#9fd8a8"/>
      <path d="M0 110c80-30 140-24 200-4s140-6 200-26v80H0z" fill="#6cc17a"/>
      <g fill="#3f9a55"><path d="M60 102l10-28 10 28z"/><path d="M76 106l8-22 8 22z"/><path d="M318 92l10-26 10 26z"/></g>
      <path d="M0 136c90-20 170-18 240-6s120 4 160-6v40H0z" fill="#4caf63"/>
    </svg>`;
  },

  reeds(flip) {
    return `<svg class="reeds-svg" viewBox="0 0 70 160" style="${flip ? 'transform:scaleX(-1)' : ''}">
      <g stroke="#2f7f3a" stroke-width="4" stroke-linecap="round" fill="none"><path d="M14 160C12 110 18 70 10 30"/><path d="M30 160c0-50 6-80 2-118"/><path d="M48 160c2-40-2-70 8-100"/></g>
      <g fill="#7a4a22"><rect x="5" y="14" width="10" height="34" rx="5"/><rect x="27" y="26" width="10" height="32" rx="5"/><rect x="51" y="44" width="10" height="28" rx="5"/></g>
      <g fill="#4caf50"><path d="M20 160c-6-30-20-50-18-80 10 30 16 50 18 80z"/><path d="M40 160c4-30 18-46 26-62-4 26-14 44-26 62z"/></g>
    </svg>`;
  },

  garland() {
    const cols = ['#ffd34d', '#ff5c7a', '#4cd6ff', '#7cf08b', '#c58bff'];
    let bulbs = '';
    for (let i = 0; i < 11; i++) { const x = 10 + i * 38, y = 18 + Math.sin(i / 10 * Math.PI) * 26; bulbs += `<g class="bulb" style="animation-delay:${(i % 5) * -.4}s"><rect x="${x - 3}" y="${y - 2}" width="6" height="6" fill="#444"/><ellipse cx="${x}" cy="${y + 10}" rx="6" ry="9" fill="${cols[i % 5]}"/></g>`; }
    return `<svg class="garland-svg" viewBox="0 0 400 70" preserveAspectRatio="none"><path d="M0 14Q200 70 400 14" stroke="#2b2b4a" stroke-width="2.5" fill="none"/>${bulbs}</svg>`;
  },

  cardBack() {
    return `<div class="cb"><svg viewBox="0 0 60 60" class="cb-em"><circle cx="30" cy="30" r="27" fill="#ffd34d"/><circle cx="30" cy="30" r="21" fill="#3b2bb8"/><circle cx="30" cy="30" r="27" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-dasharray="2 3"/><text x="30" y="40" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="29" fill="#ffd34d">H</text></svg></div>`;
  },
};

/* ---------- jolasen ikono ilustratuak (100×100) ---------- */
const GICON = {
  arrantza: () => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#bfe8ff"/><path d="M4 56c16-6 30 6 46 0s30-6 46 0v4a46 46 0 0 1-92 0z" fill="#2f8fe0"/>
    <g transform="translate(14 44) scale(.5)">${ART.fish('#ff9f43', '#ffd28a', true).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>
    <path d="M70 4v40" stroke="#555" stroke-width="2"/><path d="M70 44c0 8 8 8 8 2" stroke="#555" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`,
  puxikak: () => `<svg viewBox="0 0 100 100"><g transform="translate(8 6) scale(.5)">${ART.balloon('#4cc3ff').replace(/<svg[^>]*>|<\/svg>/g, '')}</g><g transform="translate(44 2) scale(.56)">${ART.balloon('#ff5c7a').replace(/<svg[^>]*>|<\/svg>/g, '')}</g></svg>`,
  espazioa: () => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#2a1a6e"/><g fill="#fff"><circle cx="22" cy="28" r="1.6"/><circle cx="76" cy="20" r="1.2"/><circle cx="80" cy="66" r="1.6"/><circle cx="20" cy="70" r="1"/></g>
    <g transform="rotate(35 50 50)"><path d="M50 12c12 10 16 26 14 44H36c-2-18 2-34 14-44z" fill="#f2f4ff"/><path d="M36 56l-10 12 12-2zM64 56l10 12-12-2z" fill="#ff5c7a"/><circle cx="50" cy="36" r="7" fill="#4cc3ff" stroke="#2a1a6e" stroke-width="3"/><path d="M42 58h16l-3 6h-10z" fill="#9aa0c8"/><path d="M44 64c0 10 6 18 6 18s6-8 6-18z" fill="#ffb347"/><path d="M47 64c0 6 3 11 3 11s3-5 3-11z" fill="#fff3a8"/></g></svg>`,
  satorrak: () => `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="82" rx="40" ry="11" fill="#3b2414"/>
    <path d="M26 84c0-32 11-48 24-48s24 16 24 48z" fill="#8d5a3b"/><ellipse cx="50" cy="72" rx="14" ry="12" fill="#e3b58a"/>
    <ellipse cx="50" cy="57" rx="10.5" ry="7" fill="#f2cba6"/><ellipse cx="50" cy="53.5" rx="4.6" ry="3.6" fill="#ff7aa2"/>
    <circle cx="41" cy="47" r="3.2" fill="#1d1640"/><circle cx="59" cy="47" r="3.2" fill="#1d1640"/><circle cx="40" cy="46" r="1.1" fill="#fff"/><circle cx="58" cy="46" r="1.1" fill="#fff"/>
    <rect x="47.4" y="62" width="5.2" height="5" rx="1.2" fill="#fff"/><ellipse cx="36" cy="57" rx="4" ry="2.4" fill="#ff7aa2" opacity=".45"/><ellipse cx="64" cy="57" rx="4" ry="2.4" fill="#ff7aa2" opacity=".45"/>
    <path d="M10 82c0 10 80 10 80 0-6 6-74 6-80 0z" fill="#6b4423"/>
    <g transform="rotate(-30 76 22)"><rect x="73" y="18" width="6" height="40" rx="3" fill="#b07a45"/><rect x="60" y="8" width="32" height="16" rx="5" fill="#ff5c5c"/><rect x="60" y="8" width="32" height="5" rx="2.5" fill="#fff" opacity=".3"/></g></svg>`,
  lasterketa: () => `<svg viewBox="0 0 100 100"><rect x="4" y="66" width="92" height="20" rx="4" fill="#4b5563"/><path d="M12 76h14M40 76h14M68 76h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <path d="M14 62c0-8 4-12 12-12h8l10-12h22l12 12h6c6 0 8 4 8 10v4H14z" fill="#ff4d4d"/><path d="M46 40h18l9 10H38z" fill="#bfe8ff"/><path d="M14 58h72" stroke="#fff" stroke-width="2" opacity=".4"/>
    <circle cx="32" cy="64" r="9" fill="#222"/><circle cx="32" cy="64" r="4" fill="#bbb"/><circle cx="70" cy="64" r="9" fill="#222"/><circle cx="70" cy="64" r="4" fill="#bbb"/><rect x="82" y="54" width="6" height="4" rx="2" fill="#ffe08a"/></svg>`,
  igela: () => `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="76" rx="46" ry="18" fill="#2f8fe0"/><g transform="translate(4 50) scale(.76 .5)">${ART.pad(false).replace(/<svg[^>]*>|<\/svg>/g, '')}</g><g transform="translate(18 10) scale(.54)">${ART.frog().replace(/<svg[^>]*>|<\/svg>/g, '')}</g></svg>`,
  lotu: () => `<svg viewBox="0 0 100 100"><rect x="6" y="18" width="36" height="22" rx="7" fill="#fff"/><rect x="58" y="60" width="36" height="22" rx="7" fill="#fff"/><rect x="6" y="60" width="36" height="22" rx="7" fill="#fff" opacity=".55"/><rect x="58" y="18" width="36" height="22" rx="7" fill="#fff" opacity=".55"/>
    <path d="M42 29C62 29 40 71 58 71" stroke="#2ed3a0" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="42" cy="29" r="5" fill="#2ed3a0"/><circle cx="58" cy="71" r="5" fill="#2ed3a0"/></svg>`,
  memoria: () => `<svg viewBox="0 0 100 100"><g transform="rotate(-12 34 52)"><rect x="12" y="22" width="44" height="58" rx="8" fill="#3b2bb8" stroke="#ffd34d" stroke-width="3"/><circle cx="34" cy="51" r="10" fill="none" stroke="#ffd34d" stroke-width="3"/></g>
    <g transform="rotate(10 64 50)"><rect x="44" y="18" width="44" height="58" rx="8" fill="#fff"/><rect x="52" y="40" width="28" height="6" rx="3" fill="#8f3fe0"/><rect x="56" y="50" width="20" height="5" rx="2.5" fill="#c9c3e6"/></g></svg>`,
  egia: () => `<svg viewBox="0 0 100 100"><circle cx="32" cy="54" r="24" fill="#2ed3a0"/><path d="M21 54l8 8 14-15" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="70" cy="40" r="22" fill="#ff6b6b"/><path d="M62 32l16 16M78 32L62 48" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>`,
  opariak: () => `<svg viewBox="0 0 120 124">${ART.gift('#8f3fe0', '#ffd34d').replace(/<svg[^>]*>|<\/svg>/g, '')}</svg>`,
  letrak: () => `<svg viewBox="0 0 100 100">${[['E', 8, 30, -8], ['U', 38, 22, 4], ['S', 66, 34, 10]].map(([l, x, y, r]) => `<g transform="rotate(${r} ${x + 14} ${y + 16})"><rect x="${x}" y="${y + 4}" width="28" height="32" rx="6" fill="#b07a45"/><rect x="${x}" y="${y}" width="28" height="32" rx="6" fill="#f6d9a8"/><text x="${x + 14}" y="${y + 24}" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="22" fill="#5b3a1e">${l}</text></g>`).join('')}</svg>`,
};
