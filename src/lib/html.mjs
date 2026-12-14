// Tiny templating helpers. `html` escapes every interpolated value unless it
// was produced by `html` itself or wrapped in `raw()`. Arrays are joined.
const SAFE = Symbol('safe');

class SafeString {
  constructor(value) { this.value = value; this[SAFE] = true; }
  toString() { return this.value; }
}

export const raw = (value) => new SafeString(String(value ?? ''));

export const escape = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const render = (value) => {
  if (value === null || value === undefined || value === false) return '';
  if (Array.isArray(value)) return value.map(render).join('');
  if (value && value[SAFE]) return value.value;
  return escape(value);
};

export const html = (strings, ...values) =>
  raw(strings.reduce((out, str, i) => out + str + (i < values.length ? render(values[i]) : ''), ''));

export const attrs = (obj) =>
  raw(Object.entries(obj)
    .filter(([, v]) => v !== false && v !== null && v !== undefined)
    .map(([k, v]) => (v === true ? k : `${k}="${escape(v)}"`))
    .join(' '));
