(() => {
  const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));
  if (!revealItems.length) return;

  const showAll = () => revealItems.forEach((item) => item.classList.add("is-visible"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    document.documentElement.classList.add("motion-ready");
    showAll();
    return;
  }

  revealItems.forEach((item) => {
    const delay = Number(item.dataset.revealDelay);
    if (Number.isFinite(delay) && delay > 0) {
      item.style.setProperty("--reveal-delay", `${Math.min(delay, 360)}ms`);
    }
  });

  document.documentElement.classList.add("motion-ready");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });

  revealItems.forEach((item) => observer.observe(item));
})();
