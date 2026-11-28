/** Looks up an element by id (typed loosely: the page is static and known). @param {string} id @returns {any} */
export const $ = (id) => document.getElementById(id);

export function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
