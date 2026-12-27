(() => {
  const storageKey = "taintlock-theme";
  const toggle = document.getElementById("theme-toggle");
  let currentTheme = "dark";
  let transitionTimer;

  try {
    const savedTheme = localStorage.getItem(storageKey);
    if (savedTheme === "light" || savedTheme === "dark") currentTheme = savedTheme;
  } catch (error) {
    // The dark theme remains available when browser storage is disabled.
  }

  const applyTheme = (theme) => {
    currentTheme = theme;
    document.documentElement.dataset.theme = theme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === "dark" ? "#0b121c" : "#f4f3ed";

    if (!toggle) return;
    const nextTheme = theme === "dark" ? "light" : "dark";
    const nextLabel = nextTheme === "light" ? "Light" : "Dark";
    toggle.querySelector(".theme-label").textContent = nextLabel;
    toggle.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
    toggle.title = `Switch to ${nextTheme} theme`;
  };

  applyTheme(currentTheme);
  document.documentElement.classList.add("theme-ready");

  const transitionToTheme = (theme) => {
    const root = document.documentElement;
    const body = document.body;
    window.clearTimeout(transitionTimer);
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      root.classList.remove("theme-transitioning");
      body?.classList.remove("theme-page-fade", "theme-page-fade-out", "theme-page-fade-in");
      applyTheme(theme);
      return;
    }

    if (typeof document.startViewTransition === "function") {
      try {
        root.classList.remove("theme-transitioning");
        document.startViewTransition(() => applyTheme(theme));
        return;
      } catch (error) {
        // Fall back to color transitions if a view transition is unavailable.
      }
    }

    root.classList.add("theme-transitioning");
    if (body) {
      body.classList.remove("theme-page-fade-out", "theme-page-fade-in");
      body.classList.add("theme-page-fade");
      void body.offsetWidth;
      body.classList.add("theme-page-fade-out");
      transitionTimer = window.setTimeout(() => {
        applyTheme(theme);
        body.classList.remove("theme-page-fade-out");
        body.classList.add("theme-page-fade-in");
        transitionTimer = window.setTimeout(() => {
          body.classList.remove("theme-page-fade", "theme-page-fade-in");
          root.classList.remove("theme-transitioning");
        }, 390);
      }, 180);
      return;
    }

    void root.offsetWidth;
    applyTheme(theme);
    transitionTimer = window.setTimeout(() => {
      root.classList.remove("theme-transitioning");
    }, 390);
  };

  toggle?.addEventListener("click", () => {
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    transitionToTheme(nextTheme);
    try {
      localStorage.setItem(storageKey, nextTheme);
    } catch (error) {
      // Theme changes still work for this page when browser storage is disabled.
    }
  });
})();
