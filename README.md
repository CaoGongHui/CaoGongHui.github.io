# Dear

A minimal static blog template for GitHub Pages.

## Files

- `index.html`: homepage
- `styles.css`: shared styles
- `posts/`: post pages and markdown source
- `scripts/markdown-post.js`: markdown renderer for posts

## Publish with GitHub Pages

1. Push these files to a GitHub repository.
2. Open repository `Settings -> Pages`.
3. Set the source to deploy from the main branch root.
4. GitHub Pages will publish `index.html` as the site entry.

## Add a new post

1. Copy a pair like `posts/hello.html` and `posts/hello.md`.
2. Update `data-markdown` in the HTML file if the markdown filename changes.
3. Edit the markdown file front matter and body text.
4. Add a new archive item to `index.html`.

## Markdown front matter

```md
---
title: Your post title
date: 2026-04-26
kicker: Letter 03
---
```
