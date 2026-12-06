import { useEffect, useRef, type RefObject } from 'react';

type ModalEntry = { element: HTMLElement };
const stack: ModalEntry[] = [];
let originalOverflow = '';
const selector = 'a[href],button,input:not([type="hidden"]),select,textarea,[tabindex]';

function focusable(element: HTMLElement) {
  return Array.from(element.querySelectorAll<HTMLElement>(selector)).filter(el =>
    !el.matches(':disabled') && el.tabIndex >= 0 && !el.closest('[inert],[aria-hidden="true"]') && el.getClientRects().length > 0,
  );
}

/** One keyboard owner and one body lock, including native/shared modal nesting. */
export function useModalLifecycle<T extends HTMLElement>(ref: RefObject<T | null>, open: boolean, onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    const element = ref.current;
    if (!open || !element) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const entry = { element };
    if (!stack.length) {
      originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    stack.push(entry);
    const isTop = () => stack.at(-1) === entry;
    const focusFirst = () => {
      const nodes = focusable(element);
      (nodes.find(node => !['Đóng', 'Đóng hộp thoại'].includes(node.getAttribute('aria-label') || '')) || nodes[0] || element).focus();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTop()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        close.current();
      } else if (event.key === 'Tab') {
        const nodes = focusable(element);
        event.preventDefault();
        if (!nodes.length) { element.focus(); return; }
        const index = nodes.indexOf(document.activeElement as HTMLElement);
        const next = event.shiftKey
          ? (index <= 0 ? nodes.length - 1 : index - 1)
          : (index < 0 || index >= nodes.length - 1 ? 0 : index + 1);
        nodes[next].focus();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      if (isTop() && event.target instanceof Node && !element.contains(event.target)) focusFirst();
    };
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('focusin', onFocusIn, true);
    if (element instanceof HTMLDialogElement && !element.open) element.showModal();
    const frame = requestAnimationFrame(() => { if (isTop()) focusFirst(); });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('focusin', onFocusIn, true);
      const wasTop = isTop();
      const index = stack.indexOf(entry);
      if (index >= 0) stack.splice(index, 1);
      if (element instanceof HTMLDialogElement && element.open) element.close();
      if (!stack.length) document.body.style.overflow = originalOverflow;
      if (wasTop && previous?.isConnected && (!stack.length || stack.at(-1)!.element.contains(previous))) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [open, ref]);
}
