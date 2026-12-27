# Contributing

Read the [conduct rules](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md). Discuss broad changes in an issue before implementation. Use a short-lived branch and Node 24.14+. Run npm ci --ignore-scripts and npm run verify with port 38381 free. Run npm audit and inspect npm pack --dry-run. Use npx --no-install prettier --write . to format.

Include a minimal synthetic regression test, expected exit code, migration guidance if applicable and a changelog entry. Do not add live services, production tokens or a network-dependent test. Review both allow and deny paths and keep every ambiguous path distinguishable. Use only material you can license under MIT.

Maintainers review dependency diffs, protocol revisions, disclosure reports, workflow permissions and release artifacts. Require independent review for changes to credential handling, transport, configuration and publication. Keep the compatibility table aligned with reproducible tests.

Follow SemVer. During 0.x, use minor releases for breaking changes and document migrations. Patches retain manifest semantics. Version configuration independently and reject unknown versions.
