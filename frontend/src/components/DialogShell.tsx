import { type ReactNode, useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const openDialogStack: symbol[] = [];

export interface DialogShellProps {
  readonly variant: "modal" | "drawer";
  readonly labelledBy: string;
  readonly isLocked?: boolean;
  readonly maxWidthClass?: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export function DialogShell({
  variant,
  labelledBy,
  isLocked = false,
  maxWidthClass = "max-w-lg",
  onClose,
  children,
}: DialogShellProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dialogIdRef = useRef<symbol>(Symbol("dialog"));
  const onCloseRef = useRef(onClose);
  const isLockedRef = useRef(isLocked);

  onCloseRef.current = onClose;
  isLockedRef.current = isLocked;

  useEffect(() => {
    const id = dialogIdRef.current;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    openDialogStack.push(id);

    const panel = containerRef.current;
    if (panel) {
      const focusables = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      const firstFocusable = focusables[0];
      if (firstFocusable) {
        firstFocusable.focus();
      } else {
        panel.focus();
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (openDialogStack[openDialogStack.length - 1] !== id) {
        return;
      }

      if (event.key === "Escape") {
        if (!isLockedRef.current) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (event.key === "Tab" && containerRef.current) {
        const focusables = Array.from(
          containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;

        if (event.shiftKey) {
          if (
            document.activeElement === first ||
            !containerRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !containerRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      const idx = openDialogStack.lastIndexOf(id);
      if (idx !== -1) {
        openDialogStack.splice(idx, 1);
      }
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, []);

  const isDrawer = variant === "drawer";

  return (
    <div
      className={
        isDrawer
          ? "fixed inset-0 z-40 flex justify-end bg-slate-900/40"
          : "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      }
      onClick={(event) => {
        if (event.target === event.currentTarget && !isLocked) {
          onClose();
        }
      }}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={
          isDrawer
            ? `flex h-full w-full ${maxWidthClass} flex-col overflow-y-auto border-l border-slate-200 bg-white p-6 shadow-xl focus:outline-none`
            : `max-h-[90vh] w-full ${maxWidthClass} overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-lg focus:outline-none`
        }
      >
        {children}
      </div>
    </div>
  );
}
