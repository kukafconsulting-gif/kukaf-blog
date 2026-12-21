/* Client-side keyword search & category filtering for blog.kukaf.com (GitHub Pages compatible) */
(function () {
  "use strict";

  var input = document.getElementById("site-search-input");
  var dropdown = document.getElementById("site-search-results");
  var grid = document.getElementById("article-grid");
  var cards = grid ? Array.prototype.slice.call(grid.querySelectorAll(".article-card")) : [];
  var countEl = document.getElementById("article-count");
  var emptyState = document.getElementById("search-empty-state");
  var emptyQueryWrap = document.getElementById("search-empty-query-wrap");
  var emptyQuery = document.getElementById("search-empty-query");
  var resetBtn = document.getElementById("reset-filters-btn");
  var pillContainer = document.getElementById("category-pills");
  var pills = pillContainer ? Array.prototype.slice.call(pillContainer.querySelectorAll("[data-filter-category]")) : [];

  var activeCategory = "all";
  var indexUrl = input ? (input.getAttribute("data-search-index") || "/search.json") : "/search.json";
  var searchIndex = null;
  var loadingIndex = false;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadIndex(cb) {
    if (searchIndex) {
      cb(searchIndex);
      return;
    }
    if (loadingIndex) return;
    loadingIndex = true;
    fetch(indexUrl)
      .then(function (res) {
        return res.ok ? res.json() : [];
      })
      .then(function (data) {
        searchIndex = Array.isArray(data) ? data : [];
        loadingIndex = false;
        cb(searchIndex);
      })
      .catch(function () {
        searchIndex = [];
        loadingIndex = false;
        cb(searchIndex);
      });
  }

  function renderDropdown(items, query) {
    if (!dropdown || !input) return;
    if (!query) {
      dropdown.hidden = true;
      dropdown.innerHTML = "";
      input.setAttribute("aria-expanded", "false");
      return;
    }

    if (!items.length) {
      dropdown.innerHTML =
        '<div class="search-empty">No matches for "' + escapeHtml(query) + '"</div>';
      dropdown.hidden = false;
      input.setAttribute("aria-expanded", "true");
      return;
    }

    var html = items
      .slice(0, 6)
      .map(function (item) {
        var meta = [item.category, item.date].filter(Boolean).join(" &middot; ");
        return (
          '<a class="search-result-item" role="option" href="' +
          escapeHtml(item.url) +
          '">' +
          '<span class="search-result-title">' +
          escapeHtml(item.title) +
          "</span>" +
          (meta ? '<span class="search-result-meta">' + meta + "</span>" : "") +
          "</a>"
        );
      })
      .join("");

    dropdown.innerHTML = html;
    dropdown.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function applyFilters() {
    if (!grid) return;
    var rawQuery = input ? input.value : "";
    var query = rawQuery.trim().toLowerCase();
    var terms = query ? query.split(/\s+/) : [];
    var visible = 0;

    cards.forEach(function (card) {
      var cardCat = (card.getAttribute("data-category") || "").toLowerCase();
      var haystack = (card.getAttribute("data-search") || "").toLowerCase();

      var catMatch = activeCategory === "all" || cardCat === activeCategory;
      var textMatch = !terms.length || terms.every(function (t) {
        return haystack.indexOf(t) !== -1;
      });

      var show = catMatch && textMatch;
      card.hidden = !show;
      if (show) visible += 1;
    });

    if (countEl) {
      countEl.textContent = visible + (visible === 1 ? " Article" : " Articles");
    }

    if (emptyState) {
      emptyState.hidden = visible > 0;
      if (emptyQueryWrap && emptyQuery) {
        if (query) {
          emptyQueryWrap.hidden = false;
          emptyQuery.textContent = rawQuery.trim();
        } else {
          emptyQueryWrap.hidden = true;
          emptyQuery.textContent = "";
        }
      }
    }
  }

  function setCategory(cat) {
    activeCategory = cat || "all";
    pills.forEach(function (pill) {
      var isMatch = (pill.getAttribute("data-filter-category") || "all") === activeCategory;
      pill.classList.toggle("is-active", isMatch);
      pill.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });
    applyFilters();
  }

  pills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      setCategory(pill.getAttribute("data-filter-category") || "all");
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      if (input) input.value = "";
      renderDropdown([], "");
      setCategory("all");
    });
  }

  function handleSearch() {
    if (!input) return;
    var raw = input.value;
    var query = raw.trim().toLowerCase();

    if (grid) {
      applyFilters();
      if (query) {
        var gridItems = cards
          .filter(function (c) {
            return !c.hidden;
          })
          .map(function (c) {
            var link = c.querySelector(".card-link");
            var cat = c.querySelector(".category-label, .badge-category");
            var rt = c.querySelector(".card-read-time");
            return {
              title: link ? link.textContent.trim() : "",
              url: link ? link.getAttribute("href") : "#",
              category: cat ? cat.textContent.trim() : "",
              date: rt ? rt.textContent.trim() : ""
            };
          });
        renderDropdown(gridItems, raw.trim());
      } else {
        renderDropdown([], "");
      }
      return;
    }

    if (!query) {
      renderDropdown([], "");
      return;
    }

    var terms = query.split(/\s+/);
    loadIndex(function (items) {
      var matches = items.filter(function (item) {
        var haystack = [
          item.title,
          item.category,
          item.excerpt,
          item.content
        ]
          .join(" ")
          .toLowerCase();
        return terms.every(function (t) {
          return haystack.indexOf(t) !== -1;
        });
      });
      renderDropdown(matches, raw.trim());
    });
  }

  if (input) {
    input.addEventListener("input", handleSearch);

    input.addEventListener("focus", function () {
      if (input.value.trim()) handleSearch();
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        input.value = "";
        if (grid) applyFilters();
        renderDropdown([], "");
        input.blur();
      } else if (e.key === "Enter" && grid) {
        var section = document.getElementById("articles");
        if (section) section.scrollIntoView({ behavior: "smooth" });
        renderDropdown([], "");
      }
    });
  }

  document.addEventListener("click", function (e) {
    if (dropdown && input && !e.target.closest(".site-search")) {
      dropdown.hidden = true;
      input.setAttribute("aria-expanded", "false");
    }
  });
})();
