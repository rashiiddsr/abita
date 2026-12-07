/**
 * Enter in an input field = move to the next field (like a mobile app); in the last field = submit.
 * Applies in <form>, sheets/modals ([role=dialog]) and [data-enter-scope] containers. The last field in a container without a <form>
 * presses that container's [data-submit] button. The mobile keyboard's "enter" key is labeled to match (enterkeyhint next/go).
 * Installed once in main.tsx: installEnterNext().
 */
const FIELDS = 'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]):not([disabled]):not([readonly]), select:not([disabled]), textarea:not([disabled])';
const TEXTLIKE = /^(text|email|password|search|tel|url|number|date|time|datetime-local|month|week)$/;

const scopeOf = (el: Element) => el.closest<HTMLElement>("form, [role=dialog], [data-enter-scope]");
const visible = (el: HTMLElement) => el.offsetParent !== null || el.getClientRects().length > 0;
const fieldsIn = (scope: HTMLElement) => [...scope.querySelectorAll<HTMLElement>(FIELDS)].filter(visible);

function isTextInput(el: EventTarget | null): el is HTMLInputElement {
  return el instanceof HTMLInputElement && TEXTLIKE.test(el.type || "text");
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key !== "Enter" || e.isComposing || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
  const t = e.target;
  if (!isTextInput(t)) return; // textarea: Enter = new line
  const scope = scopeOf(t);
  if (!scope) return;
  const list = fieldsIn(scope);
  const next = list[list.indexOf(t) + 1];
  if (next) {
    e.preventDefault();
    next.focus();
    return;
  }
  if (scope instanceof HTMLFormElement) return; // last field in a <form>: submit as usual
  const submit = scope.querySelector<HTMLButtonElement>("[data-submit]:not([disabled])");
  if (submit) {
    e.preventDefault();
    submit.click();
  }
}

function onFocusIn(e: FocusEvent) {
  const t = e.target;
  if (!isTextInput(t) || t.hasAttribute("data-enterkeyhint-fixed")) return;
  const scope = scopeOf(t);
  if (!scope) return;
  const list = fieldsIn(scope);
  const last = list.indexOf(t) === list.length - 1;
  t.setAttribute("enterkeyhint", !last ? "next" : scope instanceof HTMLFormElement || scope.querySelector("[data-submit]") ? "go" : "done");
}

let installed = false;
export function installEnterNext() {
  if (installed) return;
  installed = true;
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("focusin", onFocusIn);
}
