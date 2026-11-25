/**
 * Live password rule hints (sign-up, reset, profile). Never colour alone:
 * each rule shows an icon, text and colour.
 */
import { h, icon } from '../core/dom.js';

const COMMON = ['password', 'password1', '12345678', '123456789', 'qwerty123', 'perceptra', 'pakistan123', 'iloveyou'];
export const RULES = [
  { id: 'len', text: 'At least 10 characters', test: (v) => v.length >= 10 },
  { id: 'mix', text: 'Letters and numbers', test: (v) => /[a-z]/i.test(v) && /\d/.test(v) },
  { id: 'common', text: 'Not a common password', test: (v) => v.length > 0 && !COMMON.includes(v.toLowerCase()) }
];

export function passwordOk(v) {
  return RULES.every((r) => r.test(v));
}

/** Render rule hints into a <ul> and keep them in sync with the input. */
export function bindRules(input, list, hooks = {}) {
  const items = RULES.map((r) => h('li', { class: 'pc-rule', dataset: { rule: r.id, met: 'false' } }, icon('circle'), h('span', { text: r.text })));
  list.replaceChildren(...items);
  const update = () => {
    RULES.forEach((r, i) => {
      const met = r.test(input.value);
      const li = items[i];
      if (li.dataset.met === String(met)) return;
      li.dataset.met = String(met);
      li.querySelector('.bi').className = `bi ${met ? 'bi-check-circle-fill' : 'bi-circle'}`;
      hooks.onChange?.(li, met);
    });
  };
  input.addEventListener('input', update);
  update();
}
