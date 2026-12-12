"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Sheet({
  title,
  children,
  onClose,
  side = "right",
  footer,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  side?: "left" | "right" | "wide";
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const focused = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = overflow;
      focused?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={"sheet " + side}
      aria-label={title}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sheet-frame">
        <div className="sheet-heading">
          <h2>{title}</h2>
          <button
            autoFocus
            aria-label="닫기"
            title="닫기"
            type="button"
            className="icon"
            onClick={onClose}
          >
            <X size={24} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </dialog>
  );
}
