import type { Finding } from "./engine.js";
export const formats = [
  "terminal",
  "json",
  "markdown",
  "junit",
  "sarif",
] as const;
export type Format = (typeof formats)[number];
function xml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
export function render(rows: Finding[], format: Format = "terminal") {
  const failed = rows.filter((r) => r.status === "fail").length;
  const passed = rows.filter((r) => r.status === "pass").length;
  const other = rows.length - passed - failed;
  const summary =
    passed + " passed, " + failed + " failed, " + other + " unresolved";
  const details = (r: Finding) =>
    [
      r.id,
      r.severity,
      r.name,
      r.component,
      "expected " + r.expected,
      "observed " + r.observed,
      r.evidence,
      r.resolution,
      r.documentation,
    ].join(" | ");
  switch (format) {
    case "json":
      return JSON.stringify({ version: 1, findings: rows }, null, 2);
    case "junit":
      return (
        '<testsuite name="AgentFence" tests="' +
        rows.length +
        '" failures="' +
        failed +
        '" errors="' +
        other +
        '">' +
        rows
          .map((r) => {
            const tag =
              r.status === "fail"
                ? "failure"
                : r.status === "pass"
                  ? "system-out"
                  : "error";
            return (
              '<testcase classname="' +
              xml(r.component) +
              '" name="' +
              xml(r.id + " " + r.name) +
              '"><' +
              tag +
              ">" +
              xml(r.status + " " + details(r)) +
              "</" +
              tag +
              "></testcase>"
            );
          })
          .join("") +
        "</testsuite>"
      );
    case "sarif":
      return JSON.stringify(
        {
          version: "2.1.0",
          runs: [
            {
              tool: {
                driver: {
                  name: "AgentFence",
                  rules: rows.map((r) => ({
                    id: r.id,
                    helpUri: r.documentation,
                  })),
                },
              },
              invocations: [
                {
                  executionSuccessful: other === 0,
                  toolExecutionNotifications: rows
                    .filter((r) => !["pass", "fail"].includes(r.status))
                    .map((r) => ({
                      level: "error",
                      message: { text: details(r) },
                    })),
                },
              ],
              results: rows
                .filter((r) => r.status === "fail")
                .map((r) => ({
                  ruleId: r.id,
                  level: ["critical", "high"].includes(r.severity)
                    ? "error"
                    : "warning",
                  message: { text: details(r) },
                })),
            },
          ],
        },
        null,
        2,
      );
    case "markdown":
      return (
        "## AgentFence — " +
        summary +
        "\n\n" +
        rows.map((r) => "- **" + r.status + "** " + details(r)).join("\n")
      );
    case "terminal":
      return (
        rows.map((r) => r.status.toUpperCase() + " " + details(r)).join("\n") +
        "\n" +
        summary
      );
  }
}
