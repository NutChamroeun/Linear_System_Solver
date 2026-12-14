"use strict";

/* ============================================================
   TEAM ROSTER — Group 5 · A3 · ITE
   ============================================================ */
const TEAM = [
  { name: "NUT CHAMROEUN",      role: "Developer",         category: "dev",    photo: "/assets/members/ROEUN.jpg" },
  { name: "PHANG PANHA",        role: "Support Developer", category: "dev",    photo: "/assets/members/NHA.jpg" },
  { name: "NOU CHEASAMNANG",    role: "Quality Assurance", category: "qa",     photo: "/assets/members/NANG.jpg" },
  { name: "TRY KIMHORNG",       role: "Member",            category: "member", photo: "/assets/members/HORNG.png" },
  { name: "NETH MONGKOLREAKSA", role: "Member",            category: "member", photo: "/assets/members/RAKSA1.png" },
  { name: "NY KIMKHEANG",       role: "Member",            category: "member", photo: "/assets/members/KHEANG.png" },
  { name: "NORN SOTHEARITH",    role: "Member",            category: "member", photo: "/assets/members/RITH.jpg" },
  { name: "PHAN LEAKHENA",      role: "Member",            category: "member", photo: "/assets/members/leakhena.png" }
];

/* ============================================================
   URL ROUTER CONFIGURATION (History API)
   ============================================================ */
const SITE_ORIGIN = "https://math.chamroeun.site";

const ROUTES = {
  "/": {
    view: "cover",
    nav: "cover",
    title: "Linear System Solver"
  },
  "/solver": {
    view: "solver",
    nav: "solver",
    title: "ដោះស្រាយ — Linear System Solver"
  },
  "/about": {
    view: "about-us",
    nav: "about-us",
    roleFilter: "all",
    title: "អំពីពួកយើង — Linear System Solver"
  },
  "/developers": {
    view: "about-us",
    nav: "about-us",
    roleFilter: "dev",
    title: "Developers — Linear System Solver"
  },
  "/quality-assurance": {
    view: "about-us",
    nav: "about-us",
    roleFilter: "qa",
    title: "Quality Assurance — Linear System Solver"
  },
  "/members": {
    view: "about-us",
    nav: "about-us",
    roleFilter: "member",
    title: "Members — Linear System Solver"
  }
};

const ROLE_FILTER_TO_PATH = {
  all: "/about",
  dev: "/developers",
  qa: "/quality-assurance",
  member: "/members"
};

let ACTIVE_VIEW = "cover";
let ACTIVE_ROLE_FILTER = "all";

function normalizePath(pathname) {
  if (!pathname || pathname === "/index.html") return "/";
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed.toLowerCase();
}

function canUseHistoryAPI() {
  return typeof window.history !== "undefined" &&
         typeof window.history.pushState === "function" &&
         window.location.protocol !== "file:";
}

function updateCanonical(path) {
  const link = document.querySelector('link[rel="canonical"]');
  if (link) {
    link.href = path === "/" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
  }
}

function setRoleFilterUI(filter) {
  ACTIVE_ROLE_FILTER = filter;
  document.querySelectorAll("[data-role-filter]").forEach(btn => {
    btn.classList.toggle("is-active", btn.dataset.roleFilter === filter);
  });
  renderTeam(filter);
}

function renderRoute(rawPath, { scroll = true } = {}) {
  const path = normalizePath(rawPath);
  const route = ROUTES[path];

  // Close any open modals when route changes
  closeAbout(false);
  closePhotoLightbox();

  if (!route) {
    const pathEl = document.getElementById("notFoundPath");
    if (pathEl) pathEl.textContent = rawPath || "/";
    document.title = "404 — រកមិនឃើញទំព័រនេះទេ | Linear System Solver";
    showView("not-found", { navKey: null, scroll });
    return;
  }

  document.title = route.title;
  updateCanonical(path);

  if (route.view === "about-us" && route.roleFilter) {
    setRoleFilterUI(route.roleFilter);
  }

  showView(route.view, { navKey: route.nav, scroll });
}

function navigate(path, { replace = false, scroll = true } = {}) {
  const normalized = normalizePath(path);
  const current = normalizePath(window.location.pathname);

  if (canUseHistoryAPI() && normalized !== current) {
    if (replace) {
      window.history.replaceState({ path: normalized }, "", normalized);
    } else {
      window.history.pushState({ path: normalized }, "", normalized);
    }
  }

  renderRoute(normalized, { scroll });
}

/* ============================================================
   TEAM GALLERY RENDERING
   ============================================================ */
function toKhmerDigits(num) {
  const digits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return String(num).split('').map(d => digits[Number(d)] ?? d).join('');
}

function renderHomeAvatarStack() {
  const stack = document.getElementById("homeAvatarStack");
  if (!stack) return;
  stack.innerHTML = TEAM.slice(0, 6).map(m =>
    `<img src="${m.photo}" alt="${m.name}" loading="lazy" onerror="this.src='/assets/members/placeholder.svg'">`
  ).join("");
}

function renderTeam(filter = ACTIVE_ROLE_FILTER) {
  const grid = document.getElementById("teamGrid");
  if (!grid) return;

  const count = TEAM.length;
  const heroCount = document.getElementById("heroMemberCount");
  const teaserCount = document.getElementById("teaserMemberCount");
  const teamEyebrow = document.getElementById("teamEyebrow");
  const teamSubtitle = document.getElementById("teamSubtitle");
  if (heroCount) heroCount.textContent = String(count);
  if (teaserCount) teaserCount.textContent = toKhmerDigits(count);
  if (teamEyebrow) teamEyebrow.textContent = `Developers · ${count} Members`;
  if (teamSubtitle) teamSubtitle.textContent = `អ្នកអភិវឌ្ឍន៍ទាំង ${toKhmerDigits(count)} រូបនៃប្រព័ន្ធដោះស្រាយសមីការលីនេអ៊ែរ និងវិធីសាស្ត្រ Least Squares។`;

  const items = TEAM
    .map((m, idx) => ({ ...m, code: `GR5-${String(idx + 1).padStart(2, "0")}` }))
    .filter(m => filter === "all" || m.category === filter);

  grid.innerHTML = items.map((m, i) => {
    const delay = (i % 4) * 65;
    const shortNum = m.code.split("-")[1];
    return `
    <article class="photo-card reveal" style="--delay:${delay}ms" tabindex="0" role="button"
             aria-label="មើលរូបភាព ${m.name}"
             data-photo="${m.photo}" data-name="${m.name}" data-role="${m.role}" data-code="${m.code}">
      <img src="${m.photo}" alt="${m.name}" loading="lazy" onerror="this.src='/assets/members/placeholder.svg'">
      <span class="photo-zoom-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
      </span>
      <div class="photo-label photo-label--${m.category}">
        <div class="photo-label-accent" aria-hidden="true"></div>
        <div class="photo-label-main">
          <div class="photo-label-row">
            <span class="photo-role-tag photo-role-tag--${m.category}">${m.role}</span>
            <span class="photo-num mono">#${shortNum}</span>
          </div>
          <h3 class="photo-name">${m.name}</h3>
        </div>
      </div>
    </article>`;
  }).join("");

  // Wire click & keyboard lightbox preview
  grid.querySelectorAll(".photo-card").forEach(card => {
    const open = () => openPhotoLightbox({
      photo: card.dataset.photo,
      name: card.dataset.name,
      role: card.dataset.role,
      code: card.dataset.code
    });
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });
  });

  initScrollReveals();
}

/* ============================================================
   PHOTO LIGHTBOX MODAL
   ============================================================ */
function openPhotoLightbox({ photo, name, role, code }) {
  const modal = document.getElementById("photoModal");
  if (!modal) return;
  document.getElementById("lightboxImg").src = photo;
  document.getElementById("lightboxImg").alt = name;
  document.getElementById("lightboxName").textContent = name;
  document.getElementById("lightboxRole").textContent = role;
  document.getElementById("lightboxCode").textContent = `${code} · A3 · ITE`;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closePhotoLightbox() {
  const modal = document.getElementById("photoModal");
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.style.overflow = "";
}

/* ============================================================
   SCROLL REVEAL ANIMATIONS
   ============================================================ */
let revealObserver = null;

function initScrollReveals() {
  const targets = document.querySelectorAll(".reveal:not(.is-visible)");
  if (!("IntersectionObserver" in window)) {
    targets.forEach(el => el.classList.add("is-visible"));
    return;
  }

  if (revealObserver) revealObserver.disconnect();
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.06, rootMargin: "0px 0px -16px 0px" });

  targets.forEach(el => revealObserver.observe(el));
}

/* ============================================================
   NAV BAR MOTION — Sliding Indicator, Ripple & Topbar Sweep
   ============================================================ */
function updateNavIndicator(targetNavKey = ACTIVE_VIEW) {
  const nav = document.getElementById("topNav");
  const indicator = document.getElementById("navIndicator");
  if (!nav || !indicator) return;

  const activePill = targetNavKey
    ? nav.querySelector(`.nav-pill[data-nav="${targetNavKey}"]`)
    : null;

  if (!activePill) {
    indicator.classList.remove("is-visible");
    return;
  }

  const navRect = nav.getBoundingClientRect();
  const pillRect = activePill.getBoundingClientRect();
  const offsetX = pillRect.left - navRect.left;

  indicator.style.width = `${pillRect.width}px`;
  indicator.style.transform = `translate3d(${offsetX}px, 0, 0) scale(1)`;
  indicator.classList.add("is-visible");
}

function triggerNavFeedback(btn, event) {
  if (!btn) return;

  btn.classList.remove("is-clicking");
  void btn.offsetWidth;
  btn.classList.add("is-clicking");
  setTimeout(() => btn.classList.remove("is-clicking"), 440);

  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const ripple = document.createElement("span");
  ripple.className = "nav-ripple";
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;

  const clientX = event && event.clientX ? event.clientX : rect.left + rect.width / 2;
  const clientY = event && event.clientY ? event.clientY : rect.top + rect.height / 2;
  ripple.style.left = `${clientX - rect.left - size / 2}px`;
  ripple.style.top = `${clientY - rect.top - size / 2}px`;

  btn.appendChild(ripple);
  ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
}

function triggerTopbarSweep() {
  const bar = document.getElementById("topbarProgress");
  if (!bar) return;
  bar.classList.remove("is-sweeping");
  void bar.offsetWidth;
  bar.classList.add("is-sweeping");
}

/* ============================================================
   VIEW SWITCHING — cover <-> solver <-> about-us <-> not-found
   ============================================================ */
function showView(name, { navKey = name, scroll = true } = {}) {
  const changed = ACTIVE_VIEW !== name;
  ACTIVE_VIEW = name;

  document.querySelectorAll(".view").forEach(v => {
    v.hidden = v.dataset.view !== name;
  });
  document.querySelectorAll("[data-nav]").forEach(btn => {
    btn.classList.toggle("is-active", navKey !== null && btn.dataset.nav === navKey);
  });

  updateNavIndicator(navKey);
  if (changed) triggerTopbarSweep();

  if (scroll) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (name === "cover" || name === "about-us") {
    initScrollReveals();
  }
}

/* ============================================================
   ABOUT PROJECT MODAL
   ============================================================ */
function openAbout() {
  const modal = document.getElementById("aboutModal");
  if (!modal) return;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  document.querySelectorAll("[data-nav]").forEach(btn => {
    btn.classList.toggle("is-active", btn.dataset.nav === "about-modal");
  });
  updateNavIndicator("about-modal");
}

function closeAbout(restoreNav = true) {
  const modal = document.getElementById("aboutModal");
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.style.overflow = "";
  if (restoreNav) {
    const navKey = ACTIVE_VIEW === "not-found" ? null : ACTIVE_VIEW;
    document.querySelectorAll("[data-nav]").forEach(btn => {
      btn.classList.toggle("is-active", navKey !== null && btn.dataset.nav === navKey);
    });
    updateNavIndicator(navKey);
  }
}

/* ============================================================
   THEME (light / dark) — persisted in localStorage
   ============================================================ */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("ls-theme", theme);
}

function initTheme() {
  const saved = localStorage.getItem("ls-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
}

/* ============================================================
   WIRING
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  renderHomeAvatarStack();

  // Render initial route from current browser URL (fallback to "/" on file://)
  const initialPath = window.location.protocol === "file:" ? "/" : window.location.pathname;
  renderRoute(initialPath, { scroll: false });

  // Handle Browser Back / Forward buttons
  window.addEventListener("popstate", () => {
    renderRoute(window.location.pathname, { scroll: false });
  });

  // Attach tactile ripple + icon bounce to topbar menu buttons
  document.querySelectorAll(".nav-pill, .btn-about-us").forEach(btn => {
    btn.addEventListener("click", (e) => triggerNavFeedback(btn, e));
  });

  // Align sliding indicator on load, font load, and resize
  const syncIndicator = () => {
    const navKey = ACTIVE_VIEW === "not-found" ? null : ACTIVE_VIEW;
    updateNavIndicator(navKey);
  };
  requestAnimationFrame(syncIndicator);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncIndicator);
  }
  window.addEventListener("resize", syncIndicator);

  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("brandBtn").addEventListener("click", () => navigate("/"));

  document.querySelectorAll("[data-goto-cover]").forEach(btn =>
    btn.addEventListener("click", () => navigate("/"))
  );
  document.querySelectorAll("[data-goto-solver]").forEach(btn =>
    btn.addEventListener("click", () => navigate("/solver"))
  );
  document.querySelectorAll("[data-goto-about-us]").forEach(btn =>
    btn.addEventListener("click", () => navigate("/about"))
  );

  // Role filter pills on About Us page -> update URL cleanly via History API
  document.querySelectorAll("[data-role-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetPath = ROLE_FILTER_TO_PATH[btn.dataset.roleFilter] || "/about";
      navigate(targetPath, { scroll: false });
    });
  });

  // Concept cards: navigate to /solver, load preset, and auto-solve
  document.querySelectorAll("[data-try-preset]").forEach(btn => {
    btn.addEventListener("click", () => {
      const presetKey = btn.dataset.tryPreset;
      navigate("/solver");
      if (window.LinearSolver) {
        window.LinearSolver.loadPreset(presetKey);
        window.LinearSolver.solve();
      }
    });
  });

  // About Project modal
  document.querySelectorAll("[data-open-about]").forEach(btn =>
    btn.addEventListener("click", openAbout)
  );
  document.getElementById("aboutClose").addEventListener("click", () => closeAbout(true));
  document.getElementById("aboutModal").addEventListener("click", (e) => {
    if (e.target.id === "aboutModal") closeAbout(true);
  });

  // Photo Lightbox modal
  document.getElementById("photoClose").addEventListener("click", closePhotoLightbox);
  document.getElementById("photoModal").addEventListener("click", (e) => {
    if (e.target.id === "photoModal") closePhotoLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAbout(true);
      closePhotoLightbox();
    }
  });
});
