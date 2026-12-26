import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import LocomotiveScroll from "locomotive-scroll";
import "locomotive-scroll/locomotive-scroll.css";

export function scrollToSection(element) {
  if (window.__locomotiveScroll) {
    window.__locomotiveScroll.scrollTo(element);
  } else {
    element.scrollIntoView();
  }
}

export default function SmoothScroll() {
  const location = useLocation();

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncScroll = () => {
      window.__locomotiveScroll?.destroy();
      delete window.__locomotiveScroll;
      if (reducedMotion.matches) return;

      const scroll = new LocomotiveScroll({
        lenisOptions: { smoothWheel: true, duration: 1.2 },
      });
      window.__locomotiveScroll = scroll;
      if (document.body.style.overflow === "hidden") scroll.stop();
    };

    syncScroll();
    reducedMotion.addEventListener("change", syncScroll);
    return () => {
      reducedMotion.removeEventListener("change", syncScroll);
      window.__locomotiveScroll?.destroy();
      delete window.__locomotiveScroll;
    };
  }, []);

  // Scroll to hash target or top on route change
  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      const timer = setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) scrollToSection(el);
      }, 60);
      return () => clearTimeout(timer);
    }

    if (window.__locomotiveScroll) {
      window.__locomotiveScroll.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);

  return null;
}
