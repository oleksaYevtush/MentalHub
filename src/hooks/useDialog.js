import { useEffect, useRef } from "react";

export default function useDialog(onClose) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    window.__locomotiveScroll?.stop();
    document.body.style.overflow = "hidden";
    dialog.focus();
    return () => {
      document.body.style.overflow = overflow;
      window.__locomotiveScroll?.start();
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const dialog = ref.current;
      const controls = dialog.querySelectorAll("button:not(:disabled), input:not(:disabled):not([type=hidden]), a[href]");
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!dialog.contains(document.activeElement) || document.activeElement === dialog ||
          document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return ref;
}
