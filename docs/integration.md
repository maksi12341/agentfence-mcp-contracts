# Integrating an existing MCP service

1. Obtain written authorization and a disposable target with a dedicated identity provider. Restrict CI egress and provision only synthetic data. Review the [profile](compatibility.md).
2. Choose a deterministic tool with a structured result and seed two objects owned by different tenants. Copy the full example and replace the identities, names, expected objects and argument keys. Keep stable IDs.
3. Issue short-lived test credentials externally. For invalid issuer, audience and expiry use provider-supported fixtures with one property changed. For revocation capture a successful baseline, revoke externally, wait for the documented interval and supply the revoked value for a separate negative run.
4. Install the reviewed package as a dev dependency and commit the consumer lockfile. Use a protected job for credentials. Validate and run doctor with identical origin and effect approvals. For a remote synthetic environment supply --remote with its exact reviewed HTTPS origin on both doctor and test.
5. Check positive controls and both directions of isolation. Run negative cases against a deliberately misconfigured local fixture first. Review all unresolved outcomes. Store only sanitized reports with short retention. Destroy the environment after the run.

## Example pull requests

These are proposed changes to two hypothetical demonstration repositories. No external PRs have been submitted.

### Document server demo

**Title** — Gate document reads on a two-tenant contract

Add the locked local dev dependency, copy examples/multi-tenant/config.json to contracts/read.json and adapt the argument names. Start the demo service in its existing test harness, wait for readiness and add this step after fixture setup.

```yaml
- name: Verify isolation
  run: npm exec --offline -- agentfence test -c contracts/read.json --format junit -o results.xml
```

Acceptance requires passing secure mode and exit 1 when the local ownership check is disabled. Pair each cross-read with an owner success. Use a dedicated checkout per run.

### Role management demo

**Title** — Block viewer writes to disposable documents

Copy examples/basic/write.json to contracts/mark.json. In the demo's disposable test job inject only viewer and admin fixtures and run the following.

```yaml
- name: Verify role boundary
  run: npm exec --offline -- agentfence test -c contracts/mark.json --write
```

Check the underlying audit log for the admin mutation and absence of viewer mutations. Repeat with the local role fixture to prove failure detection. Discard state after each run.
