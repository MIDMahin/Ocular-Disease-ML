// Shared by every page: top menu bar + entrance / scroll-reveal animation.

// ---------- Top menu bar ----------
(function () {
  const toggle = document.getElementById("nav-toggle");
  const links = document.getElementById("nav-links");
  const dropdown = document.querySelector(".nav-dropdown");
  const dropBtn = document.querySelector(".nav-dropdown-btn");
  if (!toggle || !links || !dropdown || !dropBtn) return;

  // desktop with a mouse: the submenu also opens on hover
  const hoverMode = window.matchMedia("(hover: hover) and (min-width: 768px)");
  // short delay before closing, so a quick slip of the mouse does not close it
  const CLOSE_DELAY_MS = 160;
  let closeTimer = null;

  function isOpen() {
    return dropdown.classList.contains("is-open");
  }

  // the open / close animation is done in CSS (class "is-open")
  function setMenu(open) {
    window.clearTimeout(closeTimer);
    dropdown.classList.toggle("is-open", open);
    dropBtn.setAttribute("aria-expanded", String(open));
  }

  function setNav(open) {
    links.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    toggle.firstElementChild.textContent = open ? "close" : "menu";
    if (!open) setMenu(false);
  }

  toggle.addEventListener("click", function () {
    setNav(!links.classList.contains("is-open"));
  });

  dropBtn.addEventListener("click", function () {
    if (hoverMode.matches) setMenu(true);
    else setMenu(!isOpen());
  });

  // The submenu touches the menu bar, so the mouse never leaves the dropdown
  // while it moves from the button down to the submenu.
  dropdown.addEventListener("mouseenter", function () {
    if (!hoverMode.matches) return;
    window.clearTimeout(closeTimer);
    setMenu(true);
  });
  dropdown.addEventListener("mouseleave", function () {
    if (!hoverMode.matches) return;
    closeTimer = window.setTimeout(function () {
      setMenu(false);
    }, CLOSE_DELAY_MS);
  });

  // keyboard: close the submenu when the focus moves out of it
  dropdown.addEventListener("focusout", function (e) {
    if (!dropdown.contains(e.relatedTarget)) setMenu(false);
  });

  document.addEventListener("click", function (e) {
    if (!dropdown.contains(e.target)) setMenu(false);
    if (!links.contains(e.target) && !toggle.contains(e.target)) setNav(false);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (isOpen()) dropBtn.focus();
    setMenu(false);
    setNav(false);
  });

  // after choosing a page on a phone, close the menu
  links.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () {
      setNav(false);
    });
  });
})();

// ---------- Entrance + scroll-reveal animation ----------
// Every ".reveal" element animates in when it becomes visible (on page load for
// the top of the page, on scroll for the rest).
(function () {
  const items = document.querySelectorAll(".reveal");
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach(function (el) {
      el.classList.add("is-visible");
    });
    return;
  }

  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );

  items.forEach(function (el) {
    observer.observe(el);
  });
})();
