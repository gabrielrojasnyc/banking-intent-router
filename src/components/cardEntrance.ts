const visibleFraction = 0.2;

export function observeCardEntrances(gallery: HTMLElement | null) {
  if (!gallery || typeof IntersectionObserver === "undefined") return;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio < visibleFraction) continue;
      entry.target.setAttribute("data-entered", "");
      observer.unobserve(entry.target);
    }
  }, { threshold: visibleFraction });

  for (const card of gallery.querySelectorAll(".agent-card")) {
    observer.observe(card);
  }
  return () => observer.disconnect();
}
