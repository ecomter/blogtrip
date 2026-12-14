# Homepage maintenance

## When the public URL is confirmed

- Set an absolute canonical link and og:url on each page. Use the public homepage URL for both the root and index.html. Use the standalone tools URL without the panel fragment.
- Copy docs/sitemap.xml.example to sitemap.xml, replace the example URLs with the two canonical URLs, and add the absolute sitemap URL to robots.txt. Keep the separate blog's article URLs in its own sitemap.
- Add og:image and its alt text once a public share image is available.

## Local checks

- Edit the curated article links and summaries in the posts section of index.html. Confirm the blog URL and feed before adding automatic updates or canonical metadata.
- Keep the theme controls and theme dialog in index.html and tools.html in sync. Both pages use local MDUI, assets/css/main.css and assets/js/site-ui.js.
- assets/js/site-config.js defines the palette and quote settings. On HTTP and HTTPS, assets/js/app.js requests a fresh quote after the first render. Loading and retry feedback stay inside the quote card.
- The homepage embeds tools.html#panel below the articles and project. The form resizes with its content. The standalone tools.html loads assets/js/tools.js. Crypto libraries load on first use. Keep third-party analytics and ad scripts off this page.
- Run powershell -ExecutionPolicy Bypass -File .\scripts\smoke-check.ps1 from the project root. Check both pages at narrow and wide widths, including theme settings and links.
