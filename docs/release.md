# Owner release runbook

## Before publication

- [ ] Resolve the AgentFence naming conflict. Check registry eligibility, repository name, trademarks and confusion with unrelated security projects. The unscoped agentfence package is occupied. The working package name is agentfence-mcp-contracts. If renamed, update package metadata, lockfile, examples, smoke script and docs.
- [ ] Choose the real repository owner and Git author. Create an empty restricted GitHub repository. Set the exact repository URL with npm pkg set repository.type=git and npm pkg set repository.url=git+https://github.com/OWNER/REPOSITORY.git, substituting the real values. Refresh the lockfile with npm install --package-lock-only --ignore-scripts.
- [ ] Enable private vulnerability reporting when available, publish a private contact if needed, enable secret scanning and set protected branches, release tags and required reviewers. Review the MIT license, code and dependency licenses.
- [ ] Run npm ci --ignore-scripts, npm run verify, npm audit and npm pack --dry-run. Inspect the tarball for secrets, unrelated examples and stale build files. Use a clean checkout. Review the [threat model](threat-model.md) and test separately against the intended SDK.
- [ ] From the initialized repository run git add ., git diff --cached --check and git diff --cached. Commit with the owner's configured identity, add the approved origin and push main. With a ZIP extraction first run git init -b main. Confirm CI on GitHub, review disclosure settings and make public only after approval. Verify the reporting form is accessible.

## npm

1. Configure the protected npm-production environment with a required reviewer and restricted tag deployments. Prevent self-approval where supported. Use GitHub-hosted runners and npm 11.5.1 or later.
2. Follow [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/). Configure the exact owner, repository, release.yml and environment. Allow direct npm publish for this workflow. Confirm any first-package setup or reservation requirements in the registry. Never put a long-lived npm token in CI.
3. Update versions in package metadata, lockfile, CLI, wire client info, smoke test and changelog together. Ensure the tag points at a reviewed commit from protected main. Create and push a signed version tag such as v0.1.0 only after approval.
4. Trigger the manual release workflow for that tag, for example gh workflow run release.yml --ref v0.1.0 -f confirm=v0.1.0. Review the uploaded distribution tarball before approving the environment. The build job has no publication token. Only the publish job can request OIDC and it installs no project dependencies.
5. Verify the registry version, integrity and provenance. Test installation in a fresh consumer before creating release notes on GitHub. Deprecate defective versions and issue a patch if needed. Never reuse a tag or version.

Hosted CI, environment protection, trusted publisher association and public namespace ownership cannot be verified locally. No upload or publication is part of local verification.
