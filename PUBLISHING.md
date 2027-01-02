# Publishing

Use one branch and pull request per change. The owner reviews and merges
into `main`, selects the version and publishes the release.

## Before release

- [ ] Run `npm run build` after visual changes and check `git status --short`.
      Use `-- --full` when checking the capture tool or its cache.
- [ ] Inspect the thumbnails, stills, gallery and standalone downloads.
- [ ] `npm run qa:release` passes. For changes to a control, also run
      `npm run audit-controls -- --quick <slug>` on the affected drawing.
- [ ] `LICENSE` names the right copyright holder and year
- [ ] No absolute filesystem paths in tracked files:
      `git grep -n "/Users/" -- . ':!*.png' ':!PUBLISHING.md'` returns nothing
- [ ] `CHANGELOG.md` describes what is actually in this release

## Checking the published gallery

GitHub Pages serves the committed files from the root of `main`.
After publishing, open [the gallery](https://classiccottrell.github.io/linefield/)
and test a download offline.

## Releasing an archive

```bash
git tag -a v1.0.0 -m "linefield v1.0.0"
git push origin v1.0.0
npm run pack   # produces linefield-1.0.0.zip, named from package.json's "version"
gh release create v1.0.0 linefield-1.0.0.zip --notes-file CHANGELOG.md
```

Tag version and `package.json`'s `version` field should match.

`npm run pack` runs `git archive` against `HEAD` — it packages the last
commit, not your working tree. If you have uncommitted changes, they are
silently left out of the archive. Commit (or stash and reconcile) before
running `pack`, and confirm `git status` is clean first.

## What is deliberately not published

`shared/` is not published to npm — see `ROADMAP.md` for the reasoning.
`package.json` is `private: true`, which makes an accidental `npm publish`
fail.
