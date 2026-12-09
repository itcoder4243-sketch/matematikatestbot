// Original SVG ikonkalar va maskot ("Pifagorcha" robot). Tashqi rasm kerak emas.
import { raw } from './core.js';

const s = (paths, size = 24, sw = 2.2) => raw(`<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`);

export const icon = {
  test: (z) => s('<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4.5h6v2.5H9z"/><path d="m8.5 12 2 2 4-4"/><path d="M8.5 17.5h7"/>', z),
  book: (z) => s('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5Z"/><path d="M9 7.5h7M9 11h5"/>', z),
  target: (z) => s('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>', z),
  trophy: (z) => s('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z"/>', z),
  chart: (z) => s('<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="7" width="3" height="10" rx="1"/><rect x="15.5" y="4" width="3" height="13" rx="1"/>', z),
  medal: (z) => s('<path d="M8 3h8l-2.5 6h-3z"/><circle cx="12" cy="15" r="5.5"/><path d="m12 12.3 1 2 2.1.3-1.5 1.5.4 2.1-2-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z"/>', z, 1.8),
  user: (z) => s('<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>', z),
  bell: (z) => s('<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>', z),
  back: (z) => s('<path d="m15 5-7 7 7 7"/>', z, 2.6),
  close: (z) => s('<path d="M6 6l12 12M18 6 6 18"/>', z, 2.6),
  clock: (z) => s('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', z),
  star: (z) => s('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor"/>', z, 1.2),
  fire: (z) => s('<path d="M12 21c4 0 7-2.8 7-6.8 0-3.6-2.6-6.1-4.3-8.2-.4 2.2-1.6 3.5-2.9 4C12 7 10.9 4.8 9 3c.2 3-3 5.7-3 10.2C6 18.2 8 21 12 21Z" fill="currentColor" fill-opacity=".2"/>', z),
  bolt: (z) => s('<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z" fill="currentColor" fill-opacity=".25"/>', z),
  bolt2: (z) => s('<path d="m13 3-7 10h5l-1 8 7-10h-5z"/>', z),
  play: (z) => s('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', z, 1.5),
  repeat: (z) => s('<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.7L4 15.5M4 20v-4.5h4.5"/>', z),
  check: (z) => s('<path d="m5 12.5 4.5 4.5L19 7.5"/>', z, 2.8),
  logout: (z) => s('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 16l-4-4 4-4M5 12h11"/>', z),
  lock: (z) => s('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>', z),
  home: (z) => s('<path d="M4 11 12 4l8 7v9a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>', z),
};

// Maskot: dumaloq robot, ko'kragida π. mood: happy | think | wow | sad
export function mascot(size = 120, mood = 'happy') {
  const mouth = { happy: '<path d="M50 74 q10 9 20 0" stroke="#14213d" stroke-width="4" fill="none" stroke-linecap="round"/>',
    wow: '<ellipse cx="60" cy="76" rx="6" ry="7" fill="#14213d"/>',
    think: '<path d="M52 77 h16" stroke="#14213d" stroke-width="4" stroke-linecap="round"/>',
    sad: '<path d="M50 80 q10 -8 20 0" stroke="#14213d" stroke-width="4" fill="none" stroke-linecap="round"/>' }[mood];
  return raw(`<svg class="mascot" width="${size}" height="${size * 1.1}" viewBox="0 0 120 132" aria-hidden="true">
    <defs><linearGradient id="mb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b8cff"/><stop offset="1" stop-color="#7b5cf0"/></linearGradient>
    <linearGradient id="mf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e6edff"/></linearGradient></defs>
    <ellipse cx="60" cy="126" rx="34" ry="5" fill="#14213d" opacity=".12"/>
    <line x1="60" y1="18" x2="60" y2="6" stroke="#7b5cf0" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="6" r="5.5" fill="#ffc93c"/>
    <rect x="16" y="18" width="88" height="78" rx="30" fill="url(#mb)"/>
    <rect x="26" y="30" width="68" height="56" rx="22" fill="url(#mf)"/>
    <circle cx="46" cy="56" r="7.5" fill="#14213d"/><circle cx="74" cy="56" r="7.5" fill="#14213d"/>
    <circle cx="48.5" cy="53.5" r="2.5" fill="#fff"/><circle cx="76.5" cy="53.5" r="2.5" fill="#fff"/>
    <circle cx="36" cy="68" r="5" fill="#ff8fab" opacity=".55"/><circle cx="84" cy="68" r="5" fill="#ff8fab" opacity=".55"/>
    ${mouth}
    <rect x="34" y="96" width="52" height="24" rx="12" fill="url(#mb)"/>
    <text x="60" y="114" text-anchor="middle" font-family="Georgia,serif" font-size="20" font-weight="700" fill="#ffc93c">π</text>
    <rect x="8" y="48" width="10" height="24" rx="5" fill="#7b5cf0"/><rect x="102" y="48" width="10" height="24" rx="5" fill="#7b5cf0"/>
  </svg>`);
}

// Dashboard fonidagi suzuvchi matematik belgilar
export const floatingSymbols = () => raw(['+', '×', '÷', '=', 'π', '√', '%', '∑'].map((c, i) =>
  `<span class="fsym" style="left:${(i * 13 + 5) % 92}%;top:${(i * 29 + 10) % 80}%;animation-delay:${i * 0.7}s">${c}</span>`).join(''));
