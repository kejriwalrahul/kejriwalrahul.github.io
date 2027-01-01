# Contributor workflow

- Work on a feature branch and submit changes through a pull request; do not push directly to `master`.
- Merge every pull request using **Squash and merge** so it lands as a single commit. Do not use merge commits or rebase merges.
- Preview changes with `bundle exec jekyll serve` and share the forwarded preview URL for review.
- Keep site content in `_data/` and other content directories; keep presentation in `pages/`, `_includes/`, `_layouts/` and `static/css/`.
- Avoid editing vendored files in `static/css/semantic-ui/` unless a change specifically requires it.
- Before opening or updating a pull request, run:

  ```sh
  bundle exec jekyll build
  node --test test/*.test.js
  ```
