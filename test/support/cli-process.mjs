import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../../src/cli.mjs', import.meta.url));

export function runCli(cwd, argv, { fileSizeLimitInBlocks } = {}) {
  const args = [process.execPath, cli, ...argv];
  if (fileSizeLimitInBlocks !== undefined) {
    args.unshift('sh', '-c', 'ulimit -f "$1" && shift && exec "$@"', 'sh', String(fileSizeLimitInBlocks));
  }
  return new Promise((resolve, reject) => {
    execFile(args.shift(), args, { cwd, encoding: 'utf8', timeout: 5000, killSignal: 'SIGKILL' }, (error, stdout, stderr) => {
      if (error && !Number.isInteger(error.code)) {
        reject(error);
        return;
      }
      resolve({ exit: error?.code ?? 0, stdout, stderr });
    });
  });
}
