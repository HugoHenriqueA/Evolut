import { execFileSync } from "node:child_process";

const port = Number(process.argv[2] ?? 3001);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid port: ${process.argv[2]}`);
}

if (process.platform === "win32") {
  const command = `$listeners = netstat -ano -p tcp | Select-String '\\s+\\S+:${port}\\s+\\S+\\s+LISTENING\\s+(\\d+)\\s*$'; foreach ($line in $listeners) { $owner = [int]$line.Matches[0].Groups[1].Value; Stop-Process -Id $owner -Force -ErrorAction SilentlyContinue }`;

  execFileSync("powershell.exe", ["-NoProfile", "-Command", command], {
    stdio: "inherit",
  });
}
