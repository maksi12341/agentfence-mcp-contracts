# Interpreting checks

The [full suite](../examples/multi-tenant/config.json) names each control. Expected outcomes are declarations. Role labels alone grant nothing.

| Case                                          | Expected observation          | Verify independently                                                                       |
| --------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------ |
| anonymous or invalid                          | 401                           | A valid credential reaches the same tool                                                   |
| expired, issuer, audience, revoked            | 401 per fixture               | The credential differs in the intended property and the provider has propagated revocation |
| guest with insufficient scope                 | 403                           | Authentication succeeded before scope evaluation                                           |
| viewer and admin reading red-1                | Exact red-1 structured result | Synthetic data was seeded as expected                                                      |
| other reading red-1 and viewer reading blue-1 | 403 in both directions        | Each object exists and is readable by its owner                                            |
| other reading blue-1                          | Exact blue-1 result           | No cached red tenant data                                                                  |
| viewer and admin marking red-1                | 403 then exact marked result  | Check state independently before and after each operation                                  |

Run the write example with the demo running and `node --env-file=examples/demo-mcp-server/demo.env dist/cli.js test -c examples/basic/write.json --write`. State resets when the process exits.

Fixture modes are secure (default), auth (ignores missing or invalid credentials), tenant (ignores ownership), object (wrong returned tenant), and role (write allowed to viewer). Run only on loopback. The fixture models claim states using a static lookup. It never authenticates real users.

A valid successful structured response contradicts a denial. Wrong HTTP rejection type or mismatched structured object is also a failed contract. A mismatch alone does not establish a vulnerability. Check deployment, fixture and provider state before escalating. Redirects, malformed RPC, mismatched IDs, missing structured results, oversized responses and generic errors provide no conclusive evidence of authorization.
