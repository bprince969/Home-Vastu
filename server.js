// cPanel's "Setup Node.js App" (Passenger) runs a JS file directly — it
// can't invoke an npm script. Passenger injects PORT itself; `next start`
// already honours process.env.PORT (see next's own -p/--port CLI option).
//
// Spawns the `next` binary directly (no npm/shell layer in between, which
// left orphaned child processes holding the port across restarts — each
// Passenger restart sent SIGTERM to this process but it was never
// forwarded to the child, so the old `next start` kept running and the new
// one failed with EADDRINUSE). Forwards signals so a restart actually
// stops the previous server before starting a new one.
const path = require("path");
const { spawn } = require("child_process");

const nextBin = path.join(__dirname, "node_modules", ".bin", "next");

const child = spawn(nextBin, ["start"], {
  cwd: __dirname,
  env: process.env,
  stdio: "inherit",
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  child.kill(signal);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
