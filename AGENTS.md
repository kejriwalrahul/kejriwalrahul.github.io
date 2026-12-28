# Contributor workflow

- Work on a feature branch and submit changes through a pull request; do not push directly to `master`.
- Preview changes with `bundle exec jekyll serve` and share the forwarded preview URL for review.
- Keep site content in `_data/`, `projects/` and other content directories; keep presentation in `_includes/`, `_layouts/` and `css/`.
- Avoid editing vendored files in `css/semantic-ui/` or `js/semantic-ui/` unless a change specifically requires it.
- Before opening or updating a pull request, run:

  ```sh
  bundle exec jekyll build
  node --test test/theme-toggle.test.js
  ```
