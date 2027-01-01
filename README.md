# Technical portfolio

A Jekyll site published with GitHub Pages from the `master` branch.

This portfolio was originally built with [TechFolio](http://techfolios.github.io).
See the TechFolio quick-start guide for background on the template.

## Preview locally

Install Ruby 3.3.4 (see `.ruby-version`), Bundler and Node.js 20 or later.
Then run:

```sh
bundle install
bundle exec jekyll serve
```

Open the address printed by Jekyll, normally <http://127.0.0.1:4000/>.
The server rebuilds when source files change; refresh the page to see updates.
Stop it with Ctrl+C. Changes to `_config.yml` require a restart.

The `github-pages` gem is pinned to the version used by GitHub Pages when
this setup was added. Update the gem and lockfile together when upgrading.

## Update content

- `_data/bio.json`: home-page information, profile links and résumé entries.
- `_data/site.yml`: page title, résumé label and syntax-highlighting theme.
- `_data/projects.json`: project card titles, links, images and other metadata.
- `static/assets/`: portraits, project images and downloadable résumé PDFs.
  Project card images live in `static/assets/projects/` as WebP files no
  larger than about 720×640 pixels, which stays sharp on high-density screens.
- `_config.yml`: Jekyll build options and site URL/base path.
- `_includes/` and `_layouts/`: page presentation.
- `pages/`: page-specific markup, with permalinks preserving the site's URLs.
- `static/css/stylesheet-customizations.scss`: site-specific styling.
- `static/js/`: site JavaScript.

Jekyll reads `_data/` while building, but does not publish the raw data files,
tests or repository documentation.
The shared `section` layout uses a page's `navigation` value (`bio` or
`projects`) to highlight its menu item. Projects link to the URLs in the data;
add a separate page if a project needs its own detail page.
Each project needs a title, `projecturl`, an ISO date (`YYYY-MM-DD`) and an
`area` listed under `project-areas` in `_data/site.yml`, which also sets the
section order.
Project summaries support Markdown bold (`**important text**`); keep them to
one paragraph without links because the whole card is already a link.
Set `draft` to `true` to hide a project.
Résumé sections are grouped in `_includes/bio/`.

## Write a blog post

Create `_posts/YYYY-MM-DD-title.md` with front matter and Markdown content:

```markdown
---
title: My first post
---

Post content goes here.
```

Jekyll uses the date in the filename and publishes the post at
`/blog/YYYY/MM/DD/title/`. The site does not link to blog posts yet, but
published posts are publicly accessible by their URL. For an unpublished draft,
use `_drafts/title.md` instead; run `bundle exec jekyll serve --drafts` to
preview drafts locally.

The site no longer loads Semantic UI's JavaScript or jQuery. Use standard
HTML for video embeds instead of Semantic UI's embed component.

## Check changes

Install Google Chrome or Chromium for the browser checks. Set `CHROME_BIN`
if the browser executable is not named `google-chrome`.

```sh
bundle exec jekyll build
node --test test/*.test.js
```

CI runs the same build and test commands on pull requests and pushes to
`master`. GitHub Pages publishes `master`; opening a pull request does not
deploy it. To review a branch before merging, run the local preview and share
its forwarded URL when your development environment supports port forwarding.
