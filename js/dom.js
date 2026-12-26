// A small element builder. Text always goes in as text, never as HTML.

export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "class") element.className = value;
    else if (key.startsWith("on")) element.addEventListener(key.slice(2), value);
    else if (key === "value") element.value = value;
    else if (key === "data") for (const [name, item] of Object.entries(value)) element.dataset[name] = item;
    else if (value === true) element.setAttribute(key, "");
    else element.setAttribute(key, String(value));
  }
  for (const child of children.flat(3)) {
    if (child === null || child === undefined || child === false || child === "") continue;
    element.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return element;
}

/** A holder for one of the fixed drawings in art.js. Never pass anything else. */
export function drawing(svg, className = "") {
  const holder = document.createElement("span");
  holder.className = `drawing ${className}`.trim();
  holder.innerHTML = svg;
  return holder;
}

/** Redraw a region without losing the visitor's place in a field. Fields carry data-f. */
export function redraw(region, ...children) {
  const active = region.contains(document.activeElement) ? document.activeElement : null;
  const key = active?.dataset?.f;
  const at = active && "selectionStart" in active ? [active.selectionStart, active.selectionEnd] : null;
  const top = region.scrollTop;
  region.replaceChildren(...children.flat(3).filter(Boolean));
  region.scrollTop = top;
  if (!key) return;
  const again = region.querySelector(`[data-f="${CSS.escape(key)}"]`);
  again?.focus({ preventScroll: true });
  if (at && again?.setSelectionRange) try { again.setSelectionRange(...at); } catch { /* number fields have no selection */ }
}

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, calm() ? 0 : ms); });
