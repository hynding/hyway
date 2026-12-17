(function () {
  var root = document.documentElement;
  var toggle = document.querySelector("[data-theme-toggle]");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var dark = root.dataset.theme
        ? root.dataset.theme === "dark"
        : matchMedia("(prefers-color-scheme: dark)").matches;
      var next = dark ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("hyway-theme", next);
      } catch (e) {}
    });
  }

  // Feature results: text search + status filter.
  var search = document.querySelector("[data-filter-search]");
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-filter-item]"));
  if (search && items.length) {
    var status = "all";
    var apply = function () {
      var q = search.value.trim().toLowerCase();
      items.forEach(function (el) {
        var okText = !q || el.textContent.toLowerCase().indexOf(q) !== -1;
        var okStatus = status === "all" || el.getAttribute("data-status") === status;
        el.hidden = !(okText && okStatus);
      });
      document.querySelectorAll("[data-filter-group]").forEach(function (g) {
        g.hidden = !g.querySelector("[data-filter-item]:not([hidden])");
      });
    };
    search.addEventListener("input", apply);
    document.querySelectorAll("[data-filter-status]").forEach(function (b) {
      b.addEventListener("click", function () {
        status = b.getAttribute("data-filter-status");
        document.querySelectorAll("[data-filter-status]").forEach(function (o) {
          o.setAttribute("aria-pressed", String(o === b));
        });
        apply();
      });
    });
  }

  // Game player: switch engine in the embedded iframe.
  var frame = document.querySelector("[data-play-frame]");
  if (frame) {
    document.querySelectorAll("[data-play-src]").forEach(function (b) {
      b.addEventListener("click", function () {
        frame.src = b.getAttribute("data-play-src");
        document.querySelectorAll("[data-play-src]").forEach(function (o) {
          o.setAttribute("aria-pressed", String(o === b));
        });
      });
    });
  }
})();
