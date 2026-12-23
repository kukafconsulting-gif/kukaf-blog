/* Kukaf Technical Blog (blog.kukaf.com) — Mobile Nav, Reading Progress, Auto TOC & Responsive Tables */
(function () {
  "use strict";

  /* 1. Mobile Navigation Drawer */
  var menuBtn = document.getElementById("mobile-menu-btn");
  var drawer = document.getElementById("mobile-drawer");

  function setDrawerOpen(open) {
    if (!menuBtn || !drawer) return;
    drawer.hidden = !open;
    drawer.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", function () {
      setDrawerOpen(drawer.hidden);
    });

    drawer.addEventListener("click", function (e) {
      if (e.target.closest("a, button")) {
        setDrawerOpen(false);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !drawer.hidden) {
        setDrawerOpen(false);
        menuBtn.focus();
      }
    });
  }

  /* 1b. Accessible Contact Notice Modal */
  var dialog = document.getElementById("inquiry-dialog");
  var closeBtn = document.getElementById("inquiry-close-btn");
  var openButtons = document.querySelectorAll("[data-open-inquiry]");
  var closeButtons = document.querySelectorAll("[data-close-inquiry]");

  function openInquiry() {
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function closeInquiry() {
    if (!dialog) return;
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  }

  openButtons.forEach(function (btn) {
    btn.addEventListener("click", openInquiry);
  });

  closeButtons.forEach(function (btn) {
    btn.addEventListener("click", closeInquiry);
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", closeInquiry);
  }

  if (dialog) {
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) closeInquiry();
    });
  }

  /* 2. Responsive Table Scroll Wrappers */
  var prose = document.getElementById("article-prose") || document.querySelector(".article-prose");
  if (prose) {
    var tables = prose.querySelectorAll("table");
    tables.forEach(function (table) {
      if (table.parentElement && table.parentElement.classList.contains("table-scroll")) return;
      var wrapper = document.createElement("div");
      wrapper.className = "table-scroll";
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });
  }

  /* 3. Sticky Reading Progress Bar (Article Pages Only) */
  var progressFill = document.getElementById("reading-progress-fill");
  if (progressFill) {
    var ticking = false;

    function updateProgress() {
      ticking = false;
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop || 0;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressFill.style.width = ratio.toFixed(2) + "%";
    }

    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateProgress);
        }
      },
      { passive: true }
    );
    updateProgress();
  }

  /* 4. Auto-Generated Table of Contents + Scroll-Spy Highlight */
  var desktopToc = document.getElementById("desktop-toc");
  var desktopList = document.getElementById("desktop-toc-list");
  var mobileToc = document.getElementById("mobile-toc");
  var mobileList = document.getElementById("mobile-toc-list");

  if (prose && desktopToc && desktopList) {
    var headings = Array.prototype.slice.call(prose.querySelectorAll("h2, h3"));
    var refHeading = document.getElementById("references");
    if (refHeading) headings.push(refHeading);

    if (headings.length >= 2) {
      var usedIds = {};
      var tocLinks = [];

      headings.forEach(function (heading, idx) {
        if (!heading.id) {
          var slug = heading.textContent
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, "")
            .replace(/\s+/g, "-")
            .slice(0, 60) || ("section-" + (idx + 1));
          if (usedIds[slug]) {
            slug += "-" + (idx + 1);
          }
          usedIds[slug] = true;
          heading.id = slug;
        }

        var isSub = heading.tagName.toLowerCase() === "h3";
        var text = heading.id === "references" ? "References" : heading.textContent.trim();

        var liDesktop = document.createElement("li");
        liDesktop.className = "toc-item" + (isSub ? " toc-item--sub" : "");
        var aDesktop = document.createElement("a");
        aDesktop.href = "#" + heading.id;
        aDesktop.textContent = text;
        liDesktop.appendChild(aDesktop);
        desktopList.appendChild(liDesktop);
        tocLinks.push({ id: heading.id, link: aDesktop });

        if (mobileList) {
          var liMobile = liDesktop.cloneNode(true);
          mobileList.appendChild(liMobile);
        }
      });

      desktopToc.hidden = false;
      if (mobileToc) mobileToc.hidden = false;

      if ("IntersectionObserver" in window && tocLinks.length) {
        var activeId = tocLinks[0].id;
        function setActive(id) {
          activeId = id;
          tocLinks.forEach(function (entry) {
            entry.link.classList.toggle("is-active", entry.id === activeId);
          });
        }
        setActive(activeId);

        var observer = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                setActive(entry.target.id);
              }
            });
          },
          { rootMargin: "-90px 0px -65% 0px", threshold: 0 }
        );

        headings.forEach(function (h) {
          observer.observe(h);
        });
      }
    }
  }
})();
