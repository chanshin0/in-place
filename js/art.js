// The pictures of the place. Each is rendered from a scene in art/ and named here, with its
// size, so nothing on the page moves when one arrives. All fixed: nothing a visitor or a
// model writes ever goes through here.
const at = (file) => new URL(`../pictures/${file}`, import.meta.url).href;

/** One picture, light files first. `tall` is another framing for a phone, not a crop. */
function make({ file, size, tall, sizes = "", alt = "", plain = file }, className) {
  const holder = document.createElement("picture");
  holder.className = className;
  const source = (srcset, [width, height], media = "") => {
    const one = document.createElement("source");
    Object.assign(one, { type: "image/avif", srcset, media });
    if (sizes && !media) one.sizes = sizes;
    one.width = width;
    one.height = height;
    holder.append(one);
  };
  if (tall) source(at(`${tall.file}.avif`), tall.size, "(max-width: 640px)");
  source(sizes ? `${at(`${file}-1280.avif`)} 1280w, ${at(`${file}.avif`)} ${size[0]}w` : at(`${file}.avif`), size);
  const image = document.createElement("img");
  [image.width, image.height] = size;
  image.alt = alt;
  image.src = at(`${plain}.webp`);
  holder.append(image);
  return holder;
}

export const picture = (one, className = "") => make(one, `render ${className}`.trim());

/** The room again, a little later in the morning. The papers in it are written in one language. */
export const lights = (nth, lang) => make({ file: `room-wide-${lang}-${nth}`, plain: `room-wide-${lang}-0`, size: [2400, 1100], tall: { file: `room-tall-${lang}-${nth}`, size: [1125, 1720] }, sizes: "100vw" }, `light light-${nth}`);

/** The outline of one thing in the room. It lights up when it is pointed at or open. */
export const lit = ({ points }) => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polygon points="${points}" vector-effect="non-scaling-stroke"/></svg>`;

export const SEAL = { file: "seal", size: [96, 262] };
/** The porch at the end: two people with tea, and the desk seen through the open door. */
export const porch = (lang) => ({ file: `porch-wide-${lang}`, size: [2400, 1100], tall: { file: `porch-tall-${lang}`, size: [1125, 1400] }, sizes: "100vw" });

/** The photographs on the old board. */
export const PHOTOS = Object.fromEntries(["lanterns", "kimchi", "azalea", "bell", "moon"].map((name) => [name, { file: `photo-${name}`, size: [1100, 688] }]));

/** A seal's print, a little uneven, as ink on paper is. */
export const print = (top, bottom) => `<svg class="print" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
  <defs><filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" result="edge"/><feTurbulence type="fractalNoise" baseFrequency=".4" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -6 4.6"/><feComposite in="edge" operator="in"/></filter></defs>
  <g filter="url(#ink)"><rect x="9" y="9" width="102" height="102" rx="9" fill="none" stroke="#b32c1b" stroke-width="7"/><text x="60" y="54" text-anchor="middle" class="print-text">${top}</text><text x="60" y="94" text-anchor="middle" class="print-text">${bottom}</text></g></svg>`;
