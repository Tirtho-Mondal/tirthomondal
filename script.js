/* Tirtho Mondal — academic homepage
   1. Mobile "Menu" dropdown
   2. abstract / bibtex toggles on publications
   3. Footer year
   The page works fully without JavaScript; this only adds conveniences. */

(function () {
  "use strict";

  /* ---------- 1. Mobile menu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("nav-menu");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    menu.hidden = !open;
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    // Close after choosing a section.
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });

    // Close on Escape.
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });

    // Close if the screen grows to desktop width.
    var wide = window.matchMedia("(min-width: 768px)");
    var onWide = function () {
      if (wide.matches) setMenu(false);
    };
    if (wide.addEventListener) wide.addEventListener("change", onWide);
    else if (wide.addListener) wide.addListener(onWide);
  }

  /* ---------- 2. abstract / bibtex toggles ---------- */
  document.querySelectorAll(".toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = document.getElementById(btn.dataset.target);
      if (!target) return;
      var open = target.hidden;

      // Only one extra (abstract or bibtex) open per publication.
      var pub = btn.closest(".pub");
      if (pub) {
        pub.querySelectorAll(".extra").forEach(function (el) {
          el.hidden = true;
        });
        pub.querySelectorAll(".toggle").forEach(function (b) {
          b.setAttribute("aria-expanded", "false");
        });
      }

      target.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  /* ---------- 3. Footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
