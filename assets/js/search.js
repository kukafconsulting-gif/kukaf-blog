/* Client-side keyword search for Kukaf Dairy Consulting (GitHub Pages compatible) */
(function () {
  var input = document.getElementById("site-search-input");
  var dropdown = document.getElementById("site-search-results");
  if (!input || !dropdown) return;

  var grid = document.getElementById("article-grid");
  var cards = grid ? Array.prototype.slice.call(grid.querySelectorAll(".article-card")) : [];
  var countEl = document.getElementById("article-count");
  var emptyState = document.getElementById("search-empty-state");
  var emptyQuery = document.getElementById("search-empty-query");

  var indexUrl = input.getAttribute("data-search-index") || "/search.json";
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

  function filterCards(rawQuery) {
    if (!grid) return false;
    var query = rawQuery.trim().toLowerCase();
    var terms = query ? query.split(/\s+/) : [];
    var visible = 0;

    cards.forEach(function (card) {
      var haystack = (card.getAttribute("data-search") || "").toLowerCase();
      var match = terms.every(function (t) {
        return haystack.indexOf(t) !== -1;
      });
      card.hidden = !match;
      if (match) visible += 1;
    });

    if (countEl) {
      countEl.textContent = visible + (visible === 1 ? " Article" : " Articles");
    }
    if (emptyState) {
      emptyState.hidden = visible > 0;
      if (emptyQuery) emptyQuery.textContent = rawQuery.trim();
    }
    return true;
  }

  function handleSearch() {
    var raw = input.value;
    var query = raw.trim().toLowerCase();

    if (grid) {
      filterCards(raw);
      if (query) {
        var gridItems = cards
          .filter(function (c) {
            return !c.hidden;
          })
          .map(function (c) {
            var link = c.querySelector(".card-link");
            var cat = c.querySelector(".badge-category");
            var date = c.querySelector(".card-date");
            return {
              title: link ? link.textContent.trim() : "",
              url: link ? link.getAttribute("href") : "#",
              category: cat ? cat.textContent.trim() : "",
              date: date ? date.textContent.trim() : ""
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

  input.addEventListener("input", handleSearch);

  input.addEventListener("focus", function () {
    if (input.value.trim()) handleSearch();
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      input.value = "";
      if (grid) filterCards("");
      renderDropdown([], "");
      input.blur();
    } else if (e.key === "Enter" && grid) {
      var section = document.getElementById("articles");
      if (section) section.scrollIntoView({ behavior: "smooth" });
      renderDropdown([], "");
    }
  });

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".site-search")) {
      dropdown.hidden = true;
      input.setAttribute("aria-expanded", "false");
    }
  });
})();
