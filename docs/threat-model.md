# Threat model

Protect short-lived fixture credentials, tenant objects, runner availability, build integrity and the release decision. Trust reviewed source, dependencies, OS, DNS, CA roots, manifest, working directory and CI operator. Treat even a test server as hostile. A manifest author controls environment references and destination and therefore has the power to disclose secrets. Review changes before supplying credentials. Never run fork code with secrets, including via pull_request_target.

| Boundary           | Failure                                                 | Control and remaining exposure                                                                                                                 |
| ------------------ | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| File to parser     | Alias expansion, oversized input, unsafe keys           | Cap bytes and nesting, forbid aliases, validate strict fields. Use an isolated checkout with trusted files                                     |
| Process to network | Redirect leakage, internal routing, ambient credentials | Literal loopback or explicitly approved HTTPS origin, no redirects or auth discovery. Enforce egress allowlists externally against DNS changes |
| Runner to tool     | Writes or destructive effects                           | Require declared effects and separate opt-ins. Tool names cannot prove safety. Use disposable tenants, backups and server-side restrictions    |
| Server to process  | Slow streams, huge responses, instructions              | Deadline, serial calls, bounded bytes, JSON only, no execution. Use OS CPU and memory limits too                                               |
| Result to CI       | Spoofed success, data leakage, markup injection         | Exact expected evidence, bounded labels, escaped output and no raw bodies. Server can lie. Independently inspect storage and logs              |
| Disk to consumers  | Overwrite and symlink attacks                           | Exclusive creation in trusted directory. Protect reports as sensitive metadata and expire them                                                 |

Out of scope are compromised hosts, malicious dependencies, production scans, proving OAuth correctness, hidden side effects and timing channels. Stop on unexpected writes, revoke credentials, preserve sanitized evidence and report privately.
