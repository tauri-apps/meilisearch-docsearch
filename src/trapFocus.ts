export default function trapFocus(
  event: KeyboardEvent & { currentTarget: HTMLElement },
) {
  if (event.key !== "Tab") return;

  const modal = event.currentTarget;
  const focusableElements = modal.querySelectorAll<HTMLElement>(
    "a[href]:not([hidden]), button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden])",
  );
  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  if (!firstElement || !lastElement) return;

  const from = event.shiftKey ? firstElement : lastElement;
  const to = event.shiftKey ? lastElement : firstElement;
  if (modal.ownerDocument.activeElement === from) {
    event.preventDefault();
    to.focus();
  }
}
