// WEBLOG_PREVIEW is set by .github/workflows/preview.yml (branch `next` -> weblog-next).
// The preview gets its own title and is hidden from search engines.
const preview = Boolean(process.env.WEBLOG_PREVIEW);

// Reader's choice between the serif and the sans-serif text face.
// The choice is remembered in localStorage; without one, phones start with sans-serif.
const fontToggle = `
<style>
/* GitLab Sans (OFL-1.1). The browser downloads it only when the sans-serif face is in use. */
@font-face {
  font-family: "GitLab Sans";
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url("https://cdn.jsdelivr.net/npm/@gitlab/fonts@1.3.1/gitlab-sans/GitLabSans.woff2") format("woff2");
}
@font-face {
  font-family: "GitLab Sans";
  font-style: italic;
  font-weight: 100 900;
  font-display: swap;
  src: url("https://cdn.jsdelivr.net/npm/@gitlab/fonts@1.3.1/gitlab-sans/GitLabSans-Italic.woff2") format("woff2");
}
html[data-font="sans"] {
  --sans-serif: "GitLab Sans", -apple-system, BlinkMacSystemFont, "avenir next", avenir, helvetica,
    "helvetica neue", ubuntu, roboto, noto, "segoe ui", arial, sans-serif;
}
html[data-font="sans"] body { font-family: var(--sans-serif); }
.font-toggle {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.6rem;
  margin: 0 0 1.25rem;
  font: 13px var(--sans-serif);
  color: var(--theme-foreground-muted);
}
.font-toggle div { display: flex; }
.font-toggle button {
  min-height: 36px;
  padding: 0 0.85rem;
  border: 1px solid var(--theme-foreground-fainter);
  background: none;
  color: inherit;
  font-size: 15px;
  cursor: pointer;
}
.font-toggle button[data-font="serif"] { font-family: var(--serif); border-radius: 6px 0 0 6px; }
.font-toggle button[data-font="sans"] { font-family: var(--sans-serif); border-radius: 0 6px 6px 0; border-left: 0; }
.font-toggle button[aria-pressed="true"] {
  background: var(--theme-foreground-faintest);
  color: var(--theme-foreground);
  font-weight: 600;
}
@media print { .font-toggle { display: none; } }
</style>
<script>
(() => {
  const KEY = "weblog-font";
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  const phone = window.matchMedia("(max-width: 640px)").matches;
  root.dataset.font = saved === "serif" || saved === "sans" ? saved : phone ? "sans" : "serif";

  document.addEventListener("DOMContentLoaded", () => {
    const main = document.querySelector("#observablehq-main");
    if (!main) return;
    const bar = document.createElement("div");
    bar.className = "font-toggle";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Text font");
    bar.innerHTML = '<span>Text</span><div>'
      + '<button type="button" data-font="serif">Serif</button>'
      + '<button type="button" data-font="sans">Sans-serif</button></div>';
    const sync = () => {
      for (const b of bar.querySelectorAll("button")) {
        b.setAttribute("aria-pressed", String(b.dataset.font === root.dataset.font));
      }
    };
    bar.addEventListener("click", (event) => {
      const b = event.target.closest("button[data-font]");
      if (!b) return;
      root.dataset.font = b.dataset.font;
      try { localStorage.setItem(KEY, b.dataset.font); } catch {}
      sync();
    });
    sync();
    main.prepend(bar);
  });
})();
</script>`;

export default {
    title: preview ? 'Weblog (preview)' : 'Weblog',
    head: '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.10/dist/katex.min.css">'
        + (preview ? '\n<meta name="robots" content="noindex, nofollow">' : '')
        + fontToggle,
    pages: [
        { name: 'Understanding the p-Value', path: '/understanding-the-p-value' },
        { name: 'Node.js Unit Test Starter', path: '/nodejs-unit-test-starter' }
    ]
};
