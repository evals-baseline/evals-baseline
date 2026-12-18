import { command } from '../../src/command.mjs';

{
  function ignoreClosedReader(error) {
    if (error.code !== 'EPIPE') {
      throw error;
    }
  }

  process.stdout.on('error', ignoreClosedReader);
  process.stderr.on('error', ignoreClosedReader);

  const outcome = command(process.argv.slice(2));
  if (outcome.stdout) process.stdout.write(outcome.stdout);
  if (outcome.stderr) process.stderr.write(outcome.stderr);
  process.exitCode = outcome.exit;
}
