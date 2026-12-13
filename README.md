# Weblog

This blog is built using [Observable Framework](https://observablehq.com/framework).

## Getting Started

To preview the blog locally with interactive cells:

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Start the local preview server:**
    ```bash
    npm run dev
    ```
    This will open the site in your browser (usually at http://localhost:3000). The server supports hot reloading, so changes to files in `src/` will appear instantly.

## Building for Production

To build the static site:

```bash
npm run build
```

The output will be in the `dist/` directory.

## Preview Before Publishing

| Branch | Published at | Workflow |
|---|---|---|
| `master` | https://rtodea.github.io/weblog/ (the live site) | `.github/workflows/deploy.yml` |
| `next` | https://rtodea.github.io/weblog-next/ (preview) | `.github/workflows/preview.yml` |

Push a change to `next`, read it on the preview address, then merge `next` into `master` to publish it.
The preview is built with `WEBLOG_PREVIEW=1`, which changes the site title to "Weblog (preview)" and asks search engines not to index it.

## Project Structure

- `src/`: Contains the markdown source files and assets.
- `observablehq.config.js`: Configuration for the site (title, pages, etc.).