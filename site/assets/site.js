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

  // Tabs: one open panel, kept in the URL. A game pauses when its tab closes; see bindPageLeave
  // in languages/typescript/src/web/input, which listens for this message.
  var PAGE_LEAVE_MESSAGE = "hyway:leave";
  var list = document.querySelector("[data-tabs]");
  if (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll("[role=tab]"));
    var panelOf = function (tab) {
      return document.getElementById(tab.getAttribute("aria-controls"));
    };
    var openTab = function (tab) {
      tabs.forEach(function (other) {
        var isOpen = other === tab;
        var panel = panelOf(other);
        if (!isOpen && !panel.hidden && frame && panel.contains(frame)) {
          frame.contentWindow.postMessage(PAGE_LEAVE_MESSAGE, location.origin);
        }
        other.setAttribute("aria-selected", String(isOpen));
        other.tabIndex = isOpen ? 0 : -1;
        panel.hidden = !isOpen;
      });
    };
    var openFile = function (button) {
      var panel = button.closest("[role=tabpanel]");
      panel.querySelectorAll("[data-file]").forEach(function (other) {
        other.setAttribute("aria-pressed", String(other === button));
      });
      panel.querySelectorAll("[data-file-view]").forEach(function (view) {
        view.hidden = view.id !== button.getAttribute("data-file");
      });
    };
    var keepInUrl = function (id) {
      history.replaceState(null, "", "#" + id);
    };
    /** Opens the tab, or the file in its tab, that the URL names; the first tab when it names none. */
    var openFromUrl = function () {
      var id = location.hash.slice(1);
      var button = list.querySelector('[data-file="' + CSS.escape(id) + '"]');
      if (button) openFile(button);
      var panel = button && button.closest("[role=tabpanel]");
      var tab = tabs.filter(function (t) {
        return panelOf(t) === panel || t.getAttribute("aria-controls") === id;
      })[0];
      if (tab) openTab(tab);
    };
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function (event) {
        event.preventDefault();
        openTab(tab);
        keepInUrl(tab.getAttribute("aria-controls"));
      });
      tab.addEventListener("keydown", function (event) {
        var targets = {
          ArrowRight: tabs[(index + 1) % tabs.length],
          ArrowLeft: tabs[(index + tabs.length - 1) % tabs.length],
          Home: tabs[0],
          End: tabs[tabs.length - 1],
          " ": tab,
        };
        var target = targets[event.key];
        if (!target) return;
        event.preventDefault();
        target.focus();
        target.click();
      });
    });
    list.querySelectorAll("[data-file]").forEach(function (button) {
      button.addEventListener("click", function () {
        openFile(button);
        keepInUrl(button.getAttribute("data-file"));
      });
    });
    window.addEventListener("hashchange", openFromUrl);
    openFromUrl();
  }
})();
