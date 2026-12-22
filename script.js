/* Tirtho Mondal — academic homepage
   1. Mobile "Menu" dropdown
   2. abstract / bibtex toggles on publications
   3. Highlight the current section in the nav while scrolling
   4. Footer year
   5. Sliding gallery (right to left)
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

  /* ---------- 3. Highlight the current section in the nav ---------- */
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('.nav-links a[href^="#"], .nav-menu a[href^="#"]')
  );
  var sections = [];
  navLinks.forEach(function (a) {
    var sec = document.getElementById(a.getAttribute("href").slice(1));
    if (sec && sections.indexOf(sec) === -1) sections.push(sec);
  });

  function setActive(id) {
    navLinks.forEach(function (a) {
      var on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  var ticking = false;
  var lockUntil = 0; // after a click, keep the clicked link lit while the page scrolls there
  var lockTimer = null;

  function updateActive() {
    ticking = false;
    if (Date.now() < lockUntil) return;
    var current = "";
    // Switch as soon as a section reaches the upper third of the screen.
    var offset = Math.max(120, window.innerHeight * 0.35);
    sections.forEach(function (sec) {
      if (sec.getBoundingClientRect().top <= offset) current = sec.id;
    });
    // At the very bottom, the last (short) section wins.
    var doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2 && sections.length) {
      current = sections[sections.length - 1].id;
    }
    setActive(current);
  }

  if (sections.length) {
    // Clicking a nav link highlights it immediately.
    navLinks.forEach(function (a) {
      a.addEventListener("click", function () {
        setActive(a.getAttribute("href").slice(1));
        lockUntil = Date.now() + 1500;
      });
    });

    window.addEventListener("scroll", function () {
      // Release the click lock once scrolling has stopped.
      if (lockUntil) {
        clearTimeout(lockTimer);
        lockTimer = setTimeout(function () {
          lockUntil = 0;
        }, 120);
      }
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActive);
      }
    }, { passive: true });
    window.addEventListener("resize", updateActive);
    updateActive();
  }

  /* ---------- 4. Footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- 5. Sliding gallery ----------
     Copies the photos enough times that the strip can slide by half its
     width and loop with no gap. Without JavaScript (or with reduced motion)
     the gallery stays a still, horizontally scrollable strip. */
  var gallery = document.querySelector(".gallery");
  var track = gallery && gallery.querySelector(".gallery-track");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (gallery && track) {
    var originals = Array.prototype.slice.call(track.children);
    var SPEED = 40; // pixels per second

    var buildGallery = function () {
      // Start again from the original photos.
      gallery.classList.remove("is-moving");
      while (track.children.length > originals.length) track.removeChild(track.lastChild);
      if (still.matches) return;

      var setWidth = track.scrollWidth;
      if (!setWidth) return;
      // Copies needed: an even number, with half the strip at least as wide as the view.
      var copies = Math.max(2, Math.ceil((2 * gallery.clientWidth) / setWidth));
      if (copies % 2) copies += 1;

      for (var c = 1; c < copies; c++) {
        originals.forEach(function (fig) {
          var clone = fig.cloneNode(true);
          clone.setAttribute("aria-hidden", "true");
          clone.querySelectorAll("a").forEach(function (a) {
            a.setAttribute("tabindex", "-1");
          });
          track.appendChild(clone);
        });
      }
      var distance = (setWidth * copies) / 2;
      gallery.style.setProperty("--gallery-duration", distance / SPEED + "s");
      gallery.classList.add("is-moving");
    };

    // Wait for the images so their widths are known.
    var pending = 0;
    originals.forEach(function (fig) {
      var img = fig.querySelector("img");
      if (img && !img.complete) {
        pending++;
        img.loading = "eager";
        img.addEventListener("load", function () { if (--pending === 0) buildGallery(); });
        img.addEventListener("error", function () { if (--pending === 0) buildGallery(); });
      }
    });
    if (!pending) buildGallery();

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildGallery, 200);
    });
    if (still.addEventListener) still.addEventListener("change", buildGallery);
  }
})();
