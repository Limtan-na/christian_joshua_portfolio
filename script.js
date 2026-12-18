/* =============================================================
   Portfolio interactions
   -------------------------------------------------------------
   All behavior is vanilla JavaScript — no libraries required.
   Features:
     1. Mobile navigation menu
     2. Dark / light theme toggle (persisted in localStorage)
     3. Scroll-triggered reveal animations + skill bar fills
     4. Live GitHub repository preview
   ============================================================= */

/* -------------------------------------------------------------
   1. Mobile navigation
   The menu button toggles the "open" class on the <nav> element.
   We also keep aria-expanded in sync for screen readers.
   ------------------------------------------------------------- */
const nav = document.getElementById("nav");
const menu = document.getElementById("menu");

// Close the menu and reset its accessibility state.
function closeMenu() {
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
}

// Open/close the menu when the hamburger button is clicked.
menu.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menu.setAttribute("aria-expanded", String(open));
});

// Clicking an in-page anchor link should also close the menu.
nav.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", closeMenu);
});

// Escape is a familiar shortcut for dismissing an open menu.
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

// Keep the footer copyright year current automatically.
document.getElementById("year").textContent = new Date().getFullYear();

/* -------------------------------------------------------------
   2. Theme toggle
   The chosen theme is stored locally when browser storage is
   available; private browsing / disabled storage is tolerated.
   ------------------------------------------------------------- */
const root = document.documentElement;
const themeButton = document.getElementById("themeToggle");

// Read the saved preference, falling back to the light theme.
let savedTheme = "light";
try {
  savedTheme = localStorage.getItem("portfolio-theme") || "light";
} catch (error) {
  /* Storage unavailable — keep the default theme. */
}

root.dataset.theme = savedTheme;

// Update the button icon, label and accessible name for the current theme.
function updateThemeButton() {
  const dark = root.dataset.theme === "dark";
  themeButton.querySelector(".theme-icon").textContent = dark ? "☀" : "☾";
  themeButton.querySelector(".theme-label").textContent = dark ? "Light" : "Dark";
  themeButton.setAttribute(
    "aria-label",
    dark ? "Switch to light mode" : "Switch to dark mode"
  );
}

updateThemeButton();

// Flip the theme, remember it, and refresh the button.
themeButton.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try {
    localStorage.setItem("portfolio-theme", root.dataset.theme);
  } catch (error) {
    /* Storage unavailable — the theme still applies for this visit. */
  }
  updateThemeButton();
});

/* -------------------------------------------------------------
   3. Scroll reveal animations
   Elements get the "reveal" class up front (hidden/offset), then
   "visible" when they scroll into view. The skill bars animate by
   adding "in-view" to their parent when the about grid appears.
   ------------------------------------------------------------- */
const revealTargets = document.querySelectorAll(
  ".project,.about-grid,.education,.achievement-card,.resume-panel,.contact-top"
);

revealTargets.forEach((element) => element.classList.add("reveal"));

if ("IntersectionObserver" in window) {
  // Modern browsers: animate each element as it enters the viewport.
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");

          // The skill bars live inside the about section; trigger them too.
          if (entry.target.classList.contains("about-grid")) {
            document.querySelector(".skills")?.classList.add("in-view");
          }

          // Reveal only once — stop observing after it becomes visible.
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealTargets.forEach((element) => observer.observe(element));
} else {
  // Fallback: no observer support — show everything immediately.
  revealTargets.forEach((element) => element.classList.add("visible"));
  document.querySelector(".skills")?.classList.add("in-view");
}

/* -------------------------------------------------------------
   4. GitHub repository preview
   Fetch the six most recently updated public repos and render
   them as cards. On failure, show a graceful fallback card.
   ------------------------------------------------------------- */

// Escape text from the API before inserting it into innerHTML (XSS safety).
function esc(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

(async () => {
  const status = document.getElementById("repo-status");
  const grid = document.getElementById("repos");

  try {
    const response = await fetch(
      "https://api.github.com/users/Limtan-na/repos?sort=updated&per_page=6",
      { headers: { Accept: "application/vnd.github+json" } }
    );
    if (!response.ok) throw Error("GitHub API unavailable");

    // Exclude forks and keep at most six repositories.
    const repos = (await response.json()).filter((repo) => !repo.fork).slice(0, 6);

    status.textContent = repos.length
      ? "LATEST PUBLIC REPOSITORIES"
      : "No public repositories found yet.";

    grid.innerHTML = repos.length
      ? repos.map((repo) => `
          <a class="repo-card" href="${esc(repo.html_url)}" target="_blank" rel="noopener noreferrer">
            <span class="repo-name">${esc(repo.name)} ↗</span>
            <span class="repo-description">${esc(repo.description || "A project from my GitHub profile.")}</span>
            <span class="repo-meta">${esc(repo.language || "Repository")} · ★ ${Number(repo.stargazers_count) || 0}</span>
          </a>`).join("")
      : '<a class="repo-card" href="https://github.com/Limtan-na" target="_blank" rel="noopener noreferrer"><span class="repo-name">Browse GitHub ↗</span><span class="repo-description">Explore my public repositories.</span></a>';
  } catch (error) {
    // Network/API failure: keep the section useful instead of showing an error.
    status.textContent = "Repository preview is temporarily unavailable.";
    grid.innerHTML = '<a class="repo-card" href="https://github.com/Limtan-na" target="_blank" rel="noopener noreferrer"><span class="repo-name">Browse all repositories ↗</span><span class="repo-description">Explore my projects directly on GitHub.</span></a>';
  }
})();
