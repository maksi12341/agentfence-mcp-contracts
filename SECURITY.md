# Private security reporting

Use the repository's **Security → Report a vulnerability** form (GitHub private vulnerability reporting). The owner must enable this channel before opening the repository. If the form is unavailable, ask the owner to enable private reporting without disclosing any vulnerability details. Do not file a public exploit report. Never send live credentials, customer records or unredacted logs.

Include the affected release or commit, operating system, Node version, synthetic reproducer, expected and actual decisions, potential impact and mitigation if known. Test only systems you own or have explicit permission to test. Contact the affected service's security team directly for server-specific issues.

Maintainers should acknowledge privately within five working days, reproduce with synthetic data, agree on a disclosure timeline and coordinate a patched release and advisory. These are goals, not guaranteed response times. Rotate exposed credentials immediately.

Security fixes target the latest published minor line. During initial development only main is maintained. No version has been independently certified.
