import { execFileSync, spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync } from "node:fs";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const port = 9443;
const cli = "/Applications/Tailscale.app/Contents/MacOS/Tailscale";
const ready = ".iphone/ready.json";
const qr = resolve(".iphone/otevrit.png");
const status = (...args) =>
  JSON.parse(execFileSync(cli, [...args, "status", "--json"], { encoding: "utf8" }));
const openQR = () => {
  if (process.argv.includes("--open") && existsSync(qr)) spawn("/usr/bin/open", [qr]);
};
mkdirSync(".iphone", { recursive: true, mode: 0o700 });
if (existsSync(ready)) {
  const { pid, url } = JSON.parse(readFileSync(ready, "utf8"));
  let running = false;
  try {
    const args = execFileSync("/bin/ps", ["-p", String(pid), "-o", "command="], { encoding: "utf8" });
    running = args.includes("scripts/iphone.mjs");
  } catch {}
  if (running) {
    if (process.argv.includes("--stop")) {
      process.kill(pid, "SIGTERM");
      console.log("Ukončuji náhled na iPhonu.");
    } else {
      console.log("Hra už běží na " + url);
      openQR();
    }
    process.exit(0);
  }
  unlinkSync(ready);
}
if (process.argv.includes("--stop")) {
  console.log("Náhled právě neběží.");
  process.exit(0);
}
const ts = status();
if (ts.BackendState !== "Running") throw Error("Nejprve připoj Tailscale na Macu.");
const host = ts.Self.DNSName.replace(/\.$/, "");
const url = "https://" + host + ":" + port + "/";
const owner = ts.User[ts.Self.UserID]?.LoginName;
if (!host || !owner) throw Error("Chybí název počítače nebo přihlášený uživatel.");
if (status("serve")?.TCP?.[port])
  throw Error("Port 9443 už používá jiná služba. Její nastavení zůstává beze změny.");
const { release, files } = JSON.parse(readFileSync("docs/release.json", "utf8"));
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};
// Keep one immutable release in memory. An unrelated local build cannot change this preview.
const assets = new Map();
for (const path of [...Object.keys(files), "/sw.js"]) {
  const data = readFileSync("dist" + path);
  if (
    path === "/sw.js"
      ? !data.toString().startsWith("const release=" + JSON.stringify(release))
      : createHash("sha256").update(data).digest("hex") !== files[path]
  )
    throw Error("Neúplná verze hry. Spusť npm run build.");
  assets.set(path, data);
}
const server = createServer((req, res) => {
  if (req.headers["tailscale-user-login"] !== owner) {
    res.writeHead(403);
    res.end("Připoj iPhone přes stejný účet Tailscale.");
    return;
  }
  const name = req.url.split("?")[0];
  const path = name === "/" ? "/index.html" : name;
  if (!["GET", "HEAD"].includes(req.method) || !assets.has(path)) {
    res.writeHead(404);
    res.end();
    return;
  }
  const data = assets.get(path);
  res.writeHead(200, {
    "Content-Type": mime[extname(path)],
    "Content-Length": data.length,
    "Cache-Control": "no-cache",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy":
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'",
  });
  res.end(req.method === "HEAD" ? undefined : data);
});
server.listen(0, "127.0.0.1", () => {
  const upstream = "http://127.0.0.1:" + server.address().port;
  // A foreground Serve session owns only its own mapping and removes it on exit.
  const serve = spawn(cli, ["serve", "--https=" + port, upstream], { stdio: ["ignore", "pipe", "inherit"] });
  const finish = () => {
    serve.kill("SIGINT");
    server.close();
    server.closeAllConnections();
  };
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, finish);
  serve.once("exit", (code) => {
    if (existsSync(ready) && JSON.parse(readFileSync(ready, "utf8")).pid === process.pid) unlinkSync(ready);
    server.close();
    server.closeAllConnections();
    process.exitCode = code ?? 0;
  });
  serve.stdout.on("data", (data) => process.stdout.write(data));
  writeFileSync(ready, JSON.stringify({ pid: process.pid, url, release }), { mode: 0o600 });
  try {
    execFileSync(
      "/usr/bin/swift",
      ["-module-cache-path", resolve(tmpdir(), "playbox-cache"), "scripts/iphone-qr.swift", url, qr],
      { stdio: "inherit" },
    );
    openQR();
  } catch {
    console.warn("QR kód se nepodařilo vytvořit. Použij odkaz výše.");
  }
  console.log(
    "Milión koček · " +
      release +
      "\n" +
      url +
      "\nNech Mac zapnutý do dokončení instalace. Náhled ukončíš klávesami Ctrl+C.",
  );
});
