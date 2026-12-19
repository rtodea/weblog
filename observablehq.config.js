import { readFileSync } from 'node:fs';

// WEBLOG_PREVIEW is set by .github/workflows/preview.yml (branch `next` -> weblog-next).
// The preview gets its own title and is hidden from search engines.
const preview = Boolean(process.env.WEBLOG_PREVIEW);

// Reader preferences, shown as two small switches at the top of every page:
//   - text face: serif or sans-serif (phones start with sans-serif)
//   - theme: light or dark (follows the system until the reader picks one)
// Both choices are remembered in localStorage.

// The framework picks its light or dark theme from the system setting only. To let the reader
// force one, repeat the framework's own theme variables under html[data-theme="..."].
const frameworkStyle = (name) =>
  readFileSync(new URL(`./node_modules/@observablehq/framework/dist/style/${name}.css`, import.meta.url), 'utf8')
    .replace(/@import[^;]*;\s*/g, '');
const forcedTheme = (mode, files) =>
  files.map(frameworkStyle).join('\n').replaceAll(':root', `html[data-theme="${mode}"]`);
const themeCss = [
  forcedTheme('light', ['syntax-light', 'abstract-light', 'theme-air']),
  forcedTheme('dark', ['syntax-dark', 'abstract-dark', 'theme-near-midnight'])
].join('\n');
if (!themeCss.includes('--theme-foreground:') || !themeCss.includes('color-scheme: dark')) {
  throw new Error('Could not read the theme variables from @observablehq/framework');
}

const readerPrefs = `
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
${themeCss}
.reader-prefs {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem 0.75rem;
  margin: 0 0 1.25rem;
  color: var(--theme-foreground-muted);
}
.reader-prefs div { display: flex; }
.reader-prefs button {
  min-height: 36px;
  padding: 0 0.85rem;
  border: 1px solid var(--theme-foreground-fainter);
  background: none;
  color: inherit;
  font: 15px var(--sans-serif);
  cursor: pointer;
}
.reader-prefs button:first-child { border-radius: 6px 0 0 6px; }
.reader-prefs button:last-child { border-radius: 0 6px 6px 0; border-left: 0; }
.reader-prefs button[data-value="serif"] { font-family: var(--serif); }
.reader-prefs button[aria-pressed="true"] {
  background: var(--theme-foreground-faintest);
  color: var(--theme-foreground);
  font-weight: 600;
}
@media print { .reader-prefs { display: none; } }
</style>
<script>
(() => {
  const root = document.documentElement;
  const read = (key) => { try { return localStorage.getItem("weblog-" + key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem("weblog-" + key, value); } catch {} };
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  const font = read("font");
  const phone = window.matchMedia("(max-width: 640px)").matches;
  root.dataset.font = font === "serif" || font === "sans" ? font : phone ? "sans" : "serif";
  const theme = read("theme");
  if (theme === "light" || theme === "dark") root.dataset.theme = theme;

  const current = {
    font: () => root.dataset.font,
    theme: () => root.dataset.theme || (systemDark.matches ? "dark" : "light")
  };

  document.addEventListener("DOMContentLoaded", () => {
    const main = document.querySelector("#observablehq-main");
    if (!main) return;
    const group = (pref, label, options) =>
      '<div role="group" aria-label="' + label + '">' + options.map(([value, text]) =>
        '<button type="button" data-pref="' + pref + '" data-value="' + value + '">' + text + '</button>').join("") + '</div>';
    const bar = document.createElement("div");
    bar.className = "reader-prefs";
    bar.innerHTML = group("font", "Text font", [["serif", "Serif"], ["sans", "Sans"]])
      + group("theme", "Color theme", [["light", "Light"], ["dark", "Dark"]]);
    const sync = () => {
      for (const b of bar.querySelectorAll("button")) {
        b.setAttribute("aria-pressed", String(b.dataset.value === current[b.dataset.pref]()));
      }
    };
    bar.addEventListener("click", (event) => {
      const b = event.target.closest("button[data-pref]");
      if (!b) return;
      root.dataset[b.dataset.pref] = b.dataset.value;
      write(b.dataset.pref, b.dataset.value);
      sync();
    });
    systemDark.addEventListener("change", sync);
    sync();
    main.prepend(bar);
  });
})();
</script>`;

export default {
    title: preview ? 'Weblog (preview)' : 'Weblog',
    head: '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.10/dist/katex.min.css">'
        + (preview ? '\n<meta name="robots" content="noindex, nofollow">' : '')
        + readerPrefs,
    pages: [
        { name: 'Understanding the p-Value', path: '/understanding-the-p-value' },
        { name: 'Node.js Unit Test Starter', path: '/nodejs-unit-test-starter' }
    ]
};
