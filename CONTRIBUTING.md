# Contributing

1. Use Node.js 20 or newer.
2. Run `npm ci`.
3. Run `npm test` and `npm run check` before opening a pull request.

Do not commit downloaded Typst binaries or generated package tarballs. They are
created by the release workflow from official upstream releases.

Tests live in `test/*.test.mjs` and run with Node's built-in test runner.
`npm run check` parses every script, package, and test source file without
executing it, so it catches syntax errors in the release tooling too.

## Local development

Requires Node.js 20 or newer.

```sh
npm ci
npm test
npm run check
```

Build revision `npm.0` for Typst 0.15.0 on the current platform:

```sh
npm run build:platform -- --typst-version 0.15.0 --revision 0
npm run build:meta -- --typst-version 0.15.0 --revision 0
```

Generated tarballs are written to `artifacts/` and are intentionally ignored by
Git.

## Releases

Use the `Build and publish npm packages` workflow manually for packaging-only
changes. Choose `launcher-only` when native binaries are unchanged and set
`platform_revision` to the existing platform package revision. Use `full` only
when platform packages must also change. Record packaging changes in
`CHANGELOG.md` before publishing.

### Automatic releases

A scheduled GitHub Actions watcher checks the latest stable official Typst
release every six hours. When `<typst-version>-npm.0` is not yet published, it
dispatches the release workflow. It intentionally does not invent later
packaging revisions. Typst prereleases and drafts are ignored.

The workflow publishes platform packages before the launcher. If a run is
interrupted after a partial publication, a later check retries it and skips
package versions that already exist. npm authentication uses short-lived OIDC
credentials through Trusted Publishing; no long-lived npm token is stored.

The `Keep scheduled workflows active` workflow commits to the repository when it
has been idle for 45 days, so GitHub does not disable the scheduled watcher
after 60 days without activity.

When GitHub finds no hosted runner for a job ("The job was not acquired by
Runner"), `Rerun runner failures` reruns the failed jobs, up to three attempts.
It reruns nothing if any failed job has another cause, so real failures stay
red.

## Commit messages

Use Conventional Commits without quotes around the description:

```text
feat(cli): add platform selection
fix(builder): verify release digest
ci(release): collect package artifacts
docs(readme): clarify installation
```

Use `feat`, `fix`, `docs`, `ci`, `test`, `refactor`, or `chore` as the type.
