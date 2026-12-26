// The pictures of the place, drawn for this page. All fixed text: nothing a visitor or a
// model writes ever goes through here.

const C = {
  sky: "#f3efdc", sun: "#fbe6b4", far: "#b9cdc8", mid: "#8fb0a6", near: "#5f8a7b", close: "#33594d",
  wall: "#d3ddd5", wallLight: "#e6ece3", wallShade: "#bccac1",
  wood: "#c49462", woodLight: "#d9b184", woodDark: "#8a5f3a", woodDeep: "#573a25",
  paper: "#fcfcf7", paperShade: "#e6e9df", ink: "#1d2b28", pencil: "#66737a",
  azalea: "#c8648a", azaleaLight: "#e39ab4", coat: "#a9552f", scarf: "#e8d9b0", hair: "#3b322c",
  seal: "#b32c1b", bag: "#3f5a6b", cork: "#c6a175", corkDark: "#a37f55",
};

const ridges = (w, h, seed = 0) => `
  <rect width="${w}" height="${h}" fill="${C.sky}"/>
  <circle cx="${w * 0.66}" cy="${h * 0.24}" r="${h * 0.3}" fill="${C.sun}" opacity=".55"/>
  <circle cx="${w * 0.66}" cy="${h * 0.24}" r="${h * 0.1}" fill="#fff8e2"/>
  <path fill="${C.far}" d="M0 ${h * 0.44} Q${w * 0.12} ${h * 0.3} ${w * 0.22} ${h * 0.38} T${w * 0.45} ${h * 0.29} T${w * 0.7} ${h * 0.4} T${w} ${h * 0.31} V${h} H0Z"/>
  <path fill="${C.mid}" d="M0 ${h * 0.52} Q${w * 0.16} ${h * 0.4} ${w * 0.33} ${h * 0.51} T${w * 0.62} ${h * 0.45} T${w} ${h * 0.5} V${h} H0Z"/>
  <path fill="#e9ede2" opacity=".55" d="M0 ${h * 0.6} Q${w * 0.3} ${h * 0.53} ${w * 0.55} ${h * 0.6} T${w} ${h * 0.57} V${h * 0.66} H0Z"/>
  <path fill="${C.near}" d="M0 ${h * 0.66} Q${w * 0.2} ${h * 0.56} ${w * 0.42} ${h * 0.65} T${w * 0.8} ${h * 0.6} T${w} ${h * 0.64} V${h} H0Z"/>`;

const pine = (x, y, s) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-3 0 L-1.5 -92 L1.5 -92 L4 0Z" fill="${C.woodDeep}"/>
    <path fill="${C.close}" d="M0 -122 Q10 -100 24 -92 Q10 -92 4 -88 Q18 -72 34 -66 Q16 -66 6 -60 Q24 -42 42 -36 Q0 -28 -42 -36 Q-22 -42 -6 -60 Q-18 -66 -34 -66 Q-16 -72 -4 -88 Q-12 -92 -24 -92 Q-10 -100 0 -122Z"/>
  </g>`;

const azaleas = (x, y, s) => {
  const dots = [[0, 0, 7], [11, -6, 6], [22, 1, 7], [8, 8, 6], [31, -7, 6], [18, 10, 7], [34, 6, 6], [-9, 7, 5], [42, 1, 5], [26, -14, 5], [3, -13, 5]];
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 16 Q14 -30 50 14Z" fill="${C.close}" opacity=".7"/>${dots.map(([a, b, r], i) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${i % 3 ? C.azalea : C.azaleaLight}"/>`).join("")}</g>`;
};

/** The guest, seen from behind, sitting on the edge of the porch with a bag. */
const guest = (x, y, s, coat = C.coat) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-34 0 Q-38 -58 -13 -70 Q0 -76 13 -70 Q38 -58 34 0Z" fill="${coat}"/>
    <path d="M-6 -70 Q-10 -36 -8 0" stroke="#000" stroke-opacity=".12" stroke-width="3" fill="none"/>
    <path d="M-15 -70 Q0 -60 15 -70 L13 -82 Q0 -76 -13 -82Z" fill="${C.scarf}"/>
    <ellipse cx="0" cy="-95" rx="15.5" ry="18" fill="${C.hair}"/>
    <circle cx="2" cy="-114" r="7.5" fill="${C.hair}"/>
  </g>`;

const bag = (x, y, s) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-18 0 Q-22 -42 -12 -48 Q0 -54 12 -48 Q22 -42 18 0Z" fill="${C.bag}"/>
    <path d="M-7 -49 Q0 -62 7 -49" fill="none" stroke="${C.bag}" stroke-width="4"/>
    <rect x="-12" y="-24" width="24" height="16" rx="3" fill="#2f4552"/>
  </g>`;

const plank = (x, y, w, h) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.woodLight}"/>
  <path d="M${x} ${y + h * 0.36} H${x + w} M${x} ${y + h * 0.72} H${x + w}" stroke="${C.wood}" stroke-width="2"/>`;

const lattice = (x, y, w, h, cols, rows) => {
  const lines = [];
  for (let i = 1; i < cols; i += 1) lines.push(`M${x + (w * i) / cols} ${y} V${y + h}`);
  for (const at of rows) lines.push(`M${x} ${y + h * at} H${x + w}`);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f7f4e6"/><path d="${lines.join(" ")}" stroke="${C.woodDark}" stroke-width="3" fill="none"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${C.woodDark}" stroke-width="9"/>`;
};

/** The door: one panel slid open on the porch, the mountains and the guest. */
function door(x, y, w, h) {
  const open = w * 0.66;
  return `
  <g>
    <rect x="${x - 14}" y="${y - 14}" width="${w + 28}" height="${h + 14}" fill="${C.woodDark}"/>
    <svg x="${x}" y="${y}" width="${open}" height="${h}" viewBox="0 0 260 360" preserveAspectRatio="xMidYMax slice">
      ${ridges(260, 360)}
      ${pine(236, 262, 0.95)}${pine(20, 252, 0.6)}
      ${azaleas(18, 268, 0.9)}
      <path d="M0 268 Q120 256 260 270 V320 H0Z" fill="${C.close}"/>
      ${plank(0, 300, 260, 60)}
      ${bag(82, 312, 0.95)}${guest(146, 314, 1.08)}
    </svg>
    ${lattice(x + open, y, w - open, h, 4, [0.2, 0.25, 0.48, 0.53, 0.76, 0.81])}
    <path d="M${x + open - 3} ${y} V${y + h}" stroke="${C.woodDeep}" stroke-width="7"/>
  </g>`;
}

export function backdrop(wide) {
  if (wide) {
    return `<svg class="backdrop" viewBox="0 0 1440 520" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="wallw" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${C.wallLight}"/><stop offset="1" stop-color="${C.wall}"/></linearGradient>
        <linearGradient id="deskw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${C.woodLight}"/><stop offset="1" stop-color="${C.wood}"/></linearGradient>
      </defs>
      <rect width="1440" height="520" fill="url(#wallw)"/>
      <path d="M400 0 L900 0 L1230 398 L620 398Z" fill="#fff9e4" opacity=".5"/>
      <path d="M520 0 L560 0 L812 398 L764 398Z M700 0 L716 0 L992 398 L972 398Z" fill="${C.wallShade}" opacity=".32"/>
      <rect y="380" width="1440" height="18" fill="${C.wallShade}"/>
      ${door(52, 34, 336, 350)}
      <g>
        <path d="M1236 150 H1402" stroke="${C.woodDark}" stroke-width="10"/>
        <path d="M1254 155 V172 M1384 155 V172" stroke="${C.woodDeep}" stroke-width="6"/>
        <path d="M1268 145 Q1262 108 1290 106 Q1322 106 1316 145Z" fill="#6f7f79"/><path d="M1276 106 Q1292 84 1308 106" fill="none" stroke="#4d5a55" stroke-width="5"/><path d="M1316 122 L1332 112" stroke="#6f7f79" stroke-width="7"/>
        <path d="M1346 145 V122 H1364 V145Z" fill="${C.paper}"/><path d="M1374 145 V122 H1392 V145Z" fill="#dfe6dc"/>
      </g>
      <rect y="398" width="1440" height="122" fill="url(#deskw)"/>
      <path d="M0 440 Q380 434 760 441 T1440 438 M0 486 Q420 480 800 488 T1440 484" stroke="${C.woodDark}" stroke-opacity=".28" stroke-width="2" fill="none"/>
    </svg>`;
  }
  return `<svg class="backdrop" viewBox="0 0 390 510" aria-hidden="true" focusable="false">
      <defs><linearGradient id="deskn" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${C.woodLight}"/><stop offset="1" stop-color="${C.wood}"/></linearGradient></defs>
      <rect width="390" height="510" fill="${C.wallLight}"/>
      <path d="M150 0 L300 0 L390 160 L390 290 L260 290Z" fill="#fff9e4" opacity=".55"/>
      <rect y="284" width="390" height="10" fill="${C.wallShade}"/>
      ${door(12, 14, 152, 272)}
      <rect y="294" width="390" height="216" fill="url(#deskn)"/>
      <path d="M0 340 Q180 334 390 341 M0 410 Q200 404 390 411" stroke="${C.woodDark}" stroke-opacity=".28" stroke-width="2" fill="none"/>
    </svg>`;
}

// ---------------------------------------------------------------- the five tools and the pad

const pencilRow = (x, y, lengths) => lengths.map((length, i) => `M${x + i * 36} ${y} q${length / 4} -5 ${length / 2} 0 t${length / 2} 0`).join(" ");

export const OBJECTS = {
  schedule: `<svg viewBox="0 0 300 210" aria-hidden="true" focusable="false">
    <path d="M8 10 L292 6 L294 202 L6 206Z" fill="${C.wallShade}" transform="translate(4 5)"/>
    <path d="M8 10 L292 6 L294 200 L6 204Z" fill="${C.paper}"/>
    <path d="M24 48 L278 46 M24 74 L278 72 M24 100 L278 98 M24 126 L278 124 M24 152 L278 150 M62 34 V152 M98 34 V152 M134 34 V152 M170 34 V152 M206 34 V152 M242 34 V152" stroke="${C.pencil}" stroke-width="1.6" fill="none"/>
    <path d="${pencilRow(66, 64, [22, 20, 24, 22, 22, 20])} ${pencilRow(68, 90, [22, 26, 20, 24, 22, 26])} ${pencilRow(66, 116, [24, 22, 24, 20, 26, 22])} ${pencilRow(68, 142, [20, 24, 22, 22, 20, 22])}" stroke="${C.ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M100 48 h34 v26 h-34z" fill="${C.sun}" opacity=".8"/>
    <path d="M26 172 q40 -6 90 0 t120 -2 M26 188 q30 -5 70 0 t60 0" stroke="${C.seal}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".75"/>
    <circle cx="150" cy="16" r="6" fill="${C.woodDark}"/><circle cx="22" cy="18" r="4.5" fill="${C.woodDark}"/><circle cx="278" cy="16" r="4.5" fill="${C.woodDark}"/>
  </svg>`,
  board: `<svg viewBox="0 0 340 220" aria-hidden="true" focusable="false">
    <rect width="340" height="220" rx="4" fill="${C.woodDark}"/><rect x="11" y="11" width="318" height="198" fill="${C.cork}"/>
    <g>
      <path d="M26 26 l82 -3 l3 74 l-83 4z" fill="${C.paper}"/><path d="M34 34 l66 -2 l1 36 l-66 3z" fill="${C.mid}"/><path d="M35 70 l22 -20 l16 12 l14 -18 l14 24z" fill="${C.close}"/>
      <path d="M126 32 l76 4 l-3 92 l-77 -3z" fill="#fbf3d2"/><path d="M136 52 h52 M136 66 h46 M135 80 h52 M135 94 h30" stroke="${C.pencil}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M222 24 l90 3 l-3 66 l-89 -2z" fill="${C.paper}"/><path d="M230 33 l72 2 l-1 36 l-72 -2z" fill="#33485c"/><circle cx="284" cy="46" r="7" fill="${C.sun}"/>
      <path d="M32 118 l70 3 l-3 74 l-70 -3z" fill="#e4ecdf"/><path d="M40 138 h50 M40 152 h44 M40 166 h50" stroke="${C.pencil}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M132 142 l72 -3 l2 58 l-73 2z" fill="${C.paper}"/><path d="M140 150 l54 -2 l1 28 l-54 2z" fill="${C.azaleaLight}"/>
      <path d="M226 106 l84 -2 l2 88 l-84 3z" fill="${C.paper}"/><path d="M236 124 h62 M236 138 h54 M236 152 h62 M236 166 h36" stroke="${C.pencil}" stroke-width="2.4" stroke-linecap="round"/>
    </g>
    <g fill="${C.seal}"><circle cx="68" cy="26" r="4"/><circle cx="268" cy="27" r="4"/><circle cx="168" cy="143" r="4"/></g>
    <g fill="${C.close}"><circle cx="164" cy="36" r="4"/><circle cx="66" cy="122" r="4"/><circle cx="268" cy="108" r="4"/></g>
  </svg>`,
  guestbook: `<svg viewBox="0 0 200 130" aria-hidden="true" focusable="false">
    <ellipse cx="102" cy="118" rx="94" ry="9" fill="#000" opacity=".16"/>
    <path d="M10 100 L34 26 Q70 14 100 28 Q132 14 168 26 L192 100 Q146 88 101 104 Q56 88 10 100Z" fill="${C.close}"/>
    <path d="M18 94 L40 26 Q72 16 100 30 L101 98 Q58 82 18 94Z" fill="${C.paper}"/><path d="M184 94 L162 26 Q130 16 100 30 L101 98 Q144 82 184 94Z" fill="#f2f3ea"/>
    <path d="M46 42 q22 -5 44 2 M42 56 q24 -5 48 2 M38 70 q20 -5 36 0 M112 44 q22 -7 42 -2 M112 58 q24 -7 46 -2" stroke="${C.ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M100 30 L104 112 L111 104 L117 112 L108 30Z" fill="${C.azalea}"/>
  </svg>`,
  binder: `<svg viewBox="0 0 200 150" aria-hidden="true" focusable="false">
    <ellipse cx="102" cy="140" rx="92" ry="8" fill="#000" opacity=".16"/>
    <path d="M14 134 L30 22 L176 22 L190 134Z" fill="#7b2f25"/>
    <path d="M30 124 L43 32 L168 32 L179 124Z" fill="${C.paperShade}"/><path d="M34 118 L46 28 L166 28 L175 118Z" fill="${C.paper}"/>
    <path d="M62 52 h78 M60 68 h84 M58 84 h60" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M58 100 q40 -8 86 -2 M60 94 q40 12 84 8" stroke="${C.seal}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>
    <g fill="none" stroke="#8d9894" stroke-width="5"><path d="M72 36 Q72 12 84 12 T96 36"/><path d="M116 36 Q116 12 128 12 T140 36"/></g>
    <path d="M168 40 l14 0 l2 16 l-14 0z" fill="#d9b13c"/><path d="M171 62 l14 0 l2 16 l-14 0z" fill="${C.mid}"/><path d="M174 84 l14 0 l2 16 l-14 0z" fill="${C.azaleaLight}"/>
  </svg>`,
  ledger: `<svg viewBox="0 0 230 180" aria-hidden="true" focusable="false">
    <ellipse cx="115" cy="170" rx="84" ry="8" fill="#000" opacity=".16"/>
    <path d="M92 134 h46 l8 32 h-62z" fill="#aab2a8"/><rect x="60" y="160" width="110" height="9" rx="3" fill="#939c92"/>
    <rect x="8" y="4" width="214" height="136" rx="9" fill="#d7dbd0"/><rect x="18" y="14" width="194" height="112" fill="${C.paper}"/>
    <rect x="18" y="14" width="194" height="15" fill="#2f6b4f"/><rect x="18" y="29" width="194" height="13" fill="#e2e8df"/><rect x="18" y="42" width="16" height="84" fill="#e2e8df"/>
    <path d="M34 56 H212 M34 70 H212 M34 84 H212 M34 98 H212 M34 112 H212 M34 29 V126 M88 29 V126 M130 29 V126 M158 29 V126 M185 29 V126" stroke="#b9c4b8" stroke-width="1.4"/>
    <path d="M40 51 h34 M40 65 h26 M40 79 h36 M40 93 h30 M40 107 h28 M138 51 h12 M138 65 h12 M138 79 h12 M138 93 h12 M165 51 h10 M165 65 h10 M165 79 h10 M165 93 h10 M192 51 h12 M192 65 h12 M192 79 h12 M192 93 h12" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="115" cy="133" r="2.6" fill="#8d968c"/>
  </svg>`,
  pad: `<svg viewBox="0 0 210 120" aria-hidden="true" focusable="false">
    <ellipse cx="96" cy="110" rx="90" ry="8" fill="#000" opacity=".15"/>
    <path d="M10 104 L30 34 L146 34 L158 104Z" fill="${C.paperShade}"/><path d="M12 98 L31 28 L144 28 L155 98Z" fill="${C.paper}"/>
    <path d="M46 48 q30 -6 76 0 M43 62 q36 -6 84 0 M40 76 q20 -5 44 0" stroke="${C.pencil}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M92 88 L150 40 L157 47 L99 94 L88 97Z" fill="#d9a93c"/><path d="M92 88 L99 94 L88 97Z" fill="${C.ink}"/>
    <ellipse cx="184" cy="100" rx="20" ry="7" fill="#8f1f12"/><ellipse cx="184" cy="97" rx="20" ry="7" fill="${C.seal}"/>
    <path d="M172 92 L176 66 Q174 48 184 46 Q194 48 192 66 L196 92 Q184 98 172 92Z" fill="${C.woodDark}"/><path d="M180 52 Q178 70 178 88" stroke="${C.woodLight}" stroke-width="3" fill="none" opacity=".6"/>
  </svg>`,
};

export const STAMP = `<svg viewBox="0 0 48 64" aria-hidden="true" focusable="false"><path d="M12 46 L17 26 Q12 8 24 6 Q36 8 31 26 L36 46Z" fill="${C.woodLight}"/><rect x="8" y="46" width="32" height="8" rx="2" fill="${C.woodDeep}"/><rect x="10" y="54" width="28" height="5" fill="#fff"/></svg>`;

/** A seal's print, a little uneven, as ink on paper is. */
export const print = (top, bottom) => `<svg class="print" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
  <defs><filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4"/></filter></defs>
  <g filter="url(#ink)"><rect x="9" y="9" width="102" height="102" rx="9" fill="none" stroke="${C.seal}" stroke-width="7"/><text x="60" y="54" text-anchor="middle" class="print-text">${top}</text><text x="60" y="94" text-anchor="middle" class="print-text">${bottom}</text></g></svg>`;

// ---------------------------------------------------------------- photos on the old board

const person = (x, y, s, fill, lamp) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7 0 Q-9 -20 0 -24 Q9 -20 7 0Z" fill="${fill}"/><circle cx="0" cy="-29" r="5.5" fill="${C.hair}"/>${lamp ? `<path d="M7 -16 L13 -18 V-13" stroke="${C.hair}" stroke-width="1.6" fill="none"/><circle cx="13" cy="-8" r="9" fill="#ffdf8f" opacity=".45"/><rect x="10" y="-13" width="6" height="8" rx="1.5" fill="#ffd36b"/>` : ""}</g>`;

export const PHOTOS = {
  lanterns: `<svg viewBox="0 0 320 200" aria-hidden="true" focusable="false"><rect width="320" height="200" fill="#5d7183"/><path d="M0 78 Q60 40 120 70 T240 52 T320 74 V200 H0Z" fill="#7f94a3"/><path d="M0 128 Q90 84 180 100 T320 66 V200 H0Z" fill="#e8eef0"/><path d="M0 172 Q110 140 220 126 T320 96" stroke="#c3d0d6" stroke-width="15" fill="none" stroke-linecap="round"/>
    ${[[44, 166, 1.12], [86, 155, 1.04], [126, 146, 0.96], [164, 138, 0.88], [200, 130, 0.8], [233, 122, 0.72], [263, 113, 0.65], [290, 104, 0.58]].map(([x, y, s], i) => person(x, y, s, ["#6e3b2c", "#2f4c46", "#4b4a63", "#7a5a34"][i % 4], true)).join("")}
    <g fill="#fff">${[[30, 24], [74, 52], [118, 20], [160, 44], [204, 16], [252, 34], [296, 22], [56, 96], [140, 78], [282, 60], [20, 130], [226, 74]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join("")}</g></svg>`,
  kimchi: `<svg viewBox="0 0 320 200" aria-hidden="true" focusable="false"><rect width="320" height="200" fill="#cfd8c8"/><path d="M0 0 H320 V60 H0Z" fill="#b7c5b5"/>${[40, 90, 140, 190, 240, 286].map((x, i) => person(x, 104, 1.7, ["#a34a35", "#46665a", "#c08a3e", "#5a5f7c"][i % 4])).join("")}<path d="M10 104 H310 L320 158 H0Z" fill="${C.woodLight}"/>${[36, 78, 122, 166, 210, 252, 290].map((x, i) => `<ellipse cx="${x}" cy="${120 + (i % 2) * 14}" rx="17" ry="10" fill="${i % 2 ? "#dfe8b8" : "#c9502f"}"/>`).join("")}</svg>`,
  azalea: `<svg viewBox="0 0 320 200" aria-hidden="true" focusable="false"><rect width="320" height="200" fill="#d9e5cf"/><path d="M0 60 Q80 20 160 44 T320 30 V200 H0Z" fill="${C.mid}"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${112 + i * 7} ${182 - i * 22} H${208 - i * 7} V${200 - i * 22} H${112 + i * 7}Z" fill="${i % 2 ? "#b9bdb4" : "#cfd2c9"}"/>`).join("")}${azaleas(28, 150, 1.6)}${azaleas(52, 96, 1.2)}${azaleas(222, 146, 1.6)}${azaleas(208, 92, 1.2)}</svg>`,
  bell: `<svg viewBox="0 0 320 200" aria-hidden="true" focusable="false"><rect width="320" height="200" fill="#dfe6dd"/><path d="M0 120 Q80 84 170 112 T320 98 V200 H0Z" fill="${C.mid}"/><path d="M70 66 L160 24 L250 66 L238 72 H82Z" fill="#50605b"/><path d="M92 70 V178 M228 70 V178" stroke="${C.woodDark}" stroke-width="11"/><path d="M136 78 h48 q8 34 10 62 h-68 q2 -28 10 -62z" fill="#6b7a5d"/><path d="M126 140 h68" stroke="#53614a" stroke-width="7"/><path d="M160 140 Q196 150 222 160" stroke="#d8c08d" stroke-width="4" fill="none"/>${person(262, 182, 1.7, "#a34a35")}<path d="M228 162 L254 150" stroke="#d8c08d" stroke-width="4"/><path d="M60 178 H262 V190 H60Z" fill="#b6bab0"/></svg>`,
  moon: `<svg viewBox="0 0 320 200" aria-hidden="true" focusable="false"><rect width="320" height="200" fill="#2c4050"/><circle cx="222" cy="58" r="60" fill="#8fa3a8" opacity=".25"/><circle cx="222" cy="58" r="32" fill="#f4ecc8"/><path d="M0 130 Q80 92 160 122 T320 104 V200 H0Z" fill="#1e2f3a"/><path d="M0 160 Q120 130 320 156 V200 H0Z" fill="#14212a"/>${person(140, 120, 1, "#0f1a20")}${person(160, 121, 0.94, "#0f1a20")}</svg>`,
};

/** The porch at the end: two people, tea between them. */
export const PORCH = `<svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  ${ridges(1200, 460)}
  ${pine(130, 350, 1.7)}${pine(226, 344, 1.2)}${pine(1080, 352, 1.8)}${pine(990, 340, 1.1)}
  <path d="M0 336 Q300 316 640 332 T1200 326 V460 H0Z" fill="${C.close}"/>
  ${azaleas(300, 346, 1.5)}${azaleas(860, 340, 1.7)}${azaleas(70, 356, 1.3)}
  ${plank(0, 384, 1200, 76)}
  ${bag(462, 396, 1.25)}${guest(540, 400, 1.5)}${guest(690, 400, 1.55, "#3b6458")}
  <g transform="translate(615 398)"><ellipse cx="0" cy="0" rx="34" ry="7" fill="${C.woodDark}"/><path d="M-20 -4 V-18 H-6 V-4Z M6 -4 V-18 H20 V-4Z" fill="${C.paper}"/><path d="M-13 -24 q-5 -8 0 -15 t0 -14 M13 -24 q-5 -8 0 -15 t0 -14" stroke="#fff" stroke-width="2.6" fill="none" opacity=".8"/></g>
</svg>`;
