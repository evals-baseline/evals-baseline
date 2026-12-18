export const README = 'README.md';
export const CONTRIBUTING = 'CONTRIBUTING.md';
export const SECURITY = 'SECURITY.md';
export const ACTION_PAGE = 'docs/github-action.md';
export const REPORT_PAGE = 'docs/reading-a-report.md';
export const SITUATIONS_PAGE = 'docs/situations.md';
export const BASELINE_PAGE = 'docs/baseline.md';
export const EXIT_PAGE = 'docs/exit-codes.md';
export const WHY_PAGE = 'docs/why-a-baseline.md';

export const COMMAND_NAME = 'evals-baseline';
export const CITATION = 'Name `evals-baseline`, the exact version and commit you ran, and the reviewed suite revision.';
export const COUNTS_LINE = 'Within 2.x: three entry points, two readers, two verbs and four check statuses.';
export const ONE_LINE_ANSWER =
  'This is on the refusal list, which the specification fixes; changing it is a new major version of the specification, not a pull request.';
export const LEAVING_RULE = 'an entry leaves the list only by a new major version of the specification, never by a pull request.';
export const REFUSAL_HEADING = '## What this repository refuses, permanently';
export const COMMIT_PLACEHOLDER = '<full-length commit SHA>';
export const REFUSED = [
  'Hosted services, accounts or network access',
  'Models, judges or paid APIs',
  'Telemetry, update checks or status APIs',
  'A third reader or neutral run format',
  'Statistical tests, retries or best-of selection',
  'Global, relative or check-time allowances',
  'Automatic promotion or approval',
  'Candidate-selected controls or proof',
  'Aggregate fallback or migration by inference',
  'Multiple suites or merged references',
  'Time-based verdicts',
  'Advisory mode or failure switches',
  'Bots, comments or repository writes',
  'Additional report formats or a library API',
  'Moving aliases for the breaking change',
];
