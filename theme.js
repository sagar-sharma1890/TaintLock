(() => {
  const storageKey = "taintlock-theme";
  const toggle = document.getElementById("theme-toggle");
  let currentTheme = "dark";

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
    toggle.querySelector(".theme-icon").textContent = nextTheme === "light" ? "☼" : "☾";
    toggle.querySelector(".theme-label").textContent = nextLabel;
    toggle.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
    toggle.title = `Switch to ${nextTheme} theme`;
  };

  applyTheme(currentTheme);

  toggle?.addEventListener("click", () => {
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    try {
      localStorage.setItem(storageKey, nextTheme);
    } catch (error) {
      // Theme changes still work for this page when browser storage is disabled.
    }
  });
})();
