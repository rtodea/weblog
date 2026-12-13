// WEBLOG_PREVIEW is set by .github/workflows/preview.yml (branch `next` -> weblog-next).
// The preview gets its own title and is hidden from search engines.
const preview = Boolean(process.env.WEBLOG_PREVIEW);

export default {
    title: preview ? 'Weblog (preview)' : 'Weblog',
    head: '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.10/dist/katex.min.css">'
        + (preview ? '\n<meta name="robots" content="noindex, nofollow">' : ''),
    pages: [
        { name: 'Understanding the p-Value', path: '/understanding-the-p-value' },
        { name: 'Node.js Unit Test Starter', path: '/nodejs-unit-test-starter' }
    ]
};
