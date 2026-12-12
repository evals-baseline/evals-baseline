export const README = 'README.md';
export const CONTRIBUTING = 'CONTRIBUTING.md';
export const SECURITY = 'SECURITY.md';
export const ACTION_PAGE = 'docs/github-action.md';
export const REPORT_PAGE = 'docs/reading-a-report.md';
export const SITUATIONS_PAGE = 'docs/situations.md';
export const BASELINE_PAGE = 'docs/baseline.md';

export const COMMAND_NAME = 'evals-baseline';
export const SPECIFICATION_ADDRESS = 'https://meshin.co/spec/evals-baseline/1.0';
export const CITATION = `This project guards its agent evaluations against regression as defined by the [evals-baseline specification 1.0](${SPECIFICATION_ADDRESS}).`;
export const COUNTS_LINE =
  'Counts that will not grow within 1.x: three surfaces, two readers, three verbs and one version flag, four rules, one binding check, and nine finding ids.';
export const ONE_LINE_ANSWER =
  'This is on the refusal list, which the specification fixes; changing it is a new major version of the specification, not a pull request.';
export const LEAVING_RULE = 'an entry leaves the list only by a new major version of the specification, never by a pull request.';
export const REFUSAL_HEADING = '## What this repository refuses, permanently';
export const COMMIT_PLACEHOLDER = '<full-length commit SHA>';
export const REFUSED = [
  'A hosted service, dashboard, account, database, or any network access',
  'A neutral run format, or a third reader',
  "A request to read another tool's output (Inspect, Ragas, LangSmith, Braintrust and the rest)",
  'Statistical significance, confidence intervals, retries, flaky-test handling',
  'Relative, global or auto-adjusting tolerance, or a tolerance given at check time',
  'Updating the baseline automatically, on a pass or on a fail',
  'Calling a model, a judge or any paid API',
  'Telemetry, an update check, any outbound request',
  'Pull-request comments, bots, chat messages, badges, status APIs',
  'Failing on a date, on baseline age, or on expiry',
  'Lower-is-better metrics, or a per-metric polarity setting, in 1.x',
  'A configuration file or environment variables',
  'JSON, SARIF or JUnit output of the report',
  'More than one run or suite in a baseline, merging baselines, per-branch baselines',
  'Saying which case regressed',
  'A second moving alias for the Action beyond `v1`, such as `latest` or a floating minor',
  'A `--ci`, `--fail`, `--exit-code` or similar flag that makes failure the default',
];
