(function () {
  var STORAGE_KEY = 'quiet-corner-theme';
  var root = document.documentElement;

  function getPreferredTheme() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch (e) {}

    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function updateMetaThemeColor(theme) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    var is3d = document.body && document.body.classList.contains('page-3d');
    if (theme === 'dark') {
      meta.setAttribute('content', '#151c18');
    } else {
      meta.setAttribute('content', is3d ? '#eae8dd' : '#f4f2ea');
    }
  }

  function updateButtons(theme) {
    var isDark = theme === 'dark';
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    buttons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(isDark));
      button.setAttribute(
        'aria-label',
        isDark ? 'Switch to light mode' : 'Switch to dark mode'
      );
      button.setAttribute(
        'title',
        isDark ? 'Switch to light mode' : 'Switch to dark mode'
      );
      var icon = button.querySelector('.theme-icon');
      var label = button.querySelector('.theme-label');
      if (icon) icon.textContent = isDark ? '☀' : '☾';
      if (label) label.textContent = isDark ? 'Light' : 'Dark';
    });
  }

  function applyTheme(theme, persist) {
    var normalized = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', normalized);
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, normalized);
      } catch (e) {}
    }
    updateMetaThemeColor(normalized);
    updateButtons(normalized);
    window.dispatchEvent(
      new CustomEvent('quietcorner:themechange', {
        detail: { theme: normalized }
      })
    );
  }

  // Apply immediately if head script did not run
  if (!root.getAttribute('data-theme')) {
    root.setAttribute('data-theme', getPreferredTheme());
  }

  document.addEventListener('DOMContentLoaded', function () {
    var current = root.getAttribute('data-theme') || getPreferredTheme();
    updateMetaThemeColor(current);
    updateButtons(current);

    document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
      button.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next, true);
      });
    });

    if (window.matchMedia) {
      var media = window.matchMedia('(prefers-color-scheme: dark)');
      var onMediaChange = function (event) {
        try {
          if (localStorage.getItem(STORAGE_KEY)) return;
        } catch (e) {}
        applyTheme(event.matches ? 'dark' : 'light', false);
      };
      if (media.addEventListener) {
        media.addEventListener('change', onMediaChange);
      } else if (media.addListener) {
        media.addListener(onMediaChange);
      }
    }

    window.addEventListener('storage', function (event) {
      if (event.key === STORAGE_KEY && (event.newValue === 'dark' || event.newValue === 'light')) {
        applyTheme(event.newValue, false);
      }
    });
  });

  window.QuietCornerTheme = {
    get: function () {
      return root.getAttribute('data-theme') || getPreferredTheme();
    },
    set: function (theme) {
      applyTheme(theme, true);
    }
  };
})();
