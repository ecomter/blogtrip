# Homepage maintenance

- Edit the curated article links and summaries in the posts section of index.html. Confirm the blog URL and feed before adding automatic updates or canonical metadata.
- Keep the theme controls and theme dialog in index.html and tools.html in sync. Both pages use local MDUI, assets/css/main.css and assets/js/site-ui.js.
- assets/js/site-config.js defines the palette and quote settings. On HTTP and HTTPS, assets/js/app.js requests a fresh quote after the first render. Loading and retry feedback stay inside the quote card.
- The homepage embeds tools.html#panel below the articles and project. The form resizes with its content. The standalone tools.html loads assets/js/tools.js. Crypto libraries load on first use. Keep third-party analytics and ad scripts off this page.
- Run powershell -ExecutionPolicy Bypass -File .\scripts\smoke-check.ps1 from the project root. Check both pages at narrow and wide widths, including theme settings and links.
