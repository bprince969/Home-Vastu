// cPanel's "Setup Node.js App" (Passenger) runs a JS file directly — it
// can't invoke an npm script. Passenger injects PORT itself; `next start`
// already honours process.env.PORT (see next's own -p/--port CLI option),
// so this just spawns it and stays alive as long as that child process does.
const { spawn } = require("child_process");

const child = spawn("npm", ["run", "start"], {
  cwd: __dirname,
  env: process.env,
  stdio: "inherit",
  shell: true,
});

child.on("exit", (code) => process.exit(code ?? 0));
