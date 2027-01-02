import { useEffect, useRef, useState } from 'react';

export function useDropdown<T extends HTMLElement = HTMLDivElement>(
  onDismiss?: () => void
) {
  const [open, setOpen] = useState(false);
  const ref = useRef<T>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      const path = event.composedPath();
      if (
        (ref.current && path.includes(ref.current)) ||
        (triggerRef.current && path.includes(triggerRef.current))
      )
        return;
      setOpen(false);
      onDismiss?.();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('click', outside, true);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('click', outside, true);
      document.removeEventListener('keydown', escape);
    };
  }, [open, onDismiss]);
  return { open, setOpen, ref, triggerRef };
}
