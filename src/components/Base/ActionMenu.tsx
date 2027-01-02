import type { ReactNode } from 'react';
import { EllipsisVertical } from 'lucide-react';
import { useDropdown } from '@/hooks/useDropdown';

export default function ActionMenu({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const { ref, open, setOpen } = useDropdown<HTMLDetailsElement>();
  return (
    <details
      ref={ref}
      open={open}
      onClickCapture={(event) => {
        if (event.target instanceof Element && event.target.closest('button,a'))
          setOpen(false);
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          setOpen(false);
      }}
    >
      <summary
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          setOpen(!open);
        }}
      >
        <EllipsisVertical size={18} />
      </summary>
      {children}
    </details>
  );
}
