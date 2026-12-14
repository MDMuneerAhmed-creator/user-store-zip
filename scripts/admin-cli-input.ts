import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

export function assertLocalAdminDatabase(): void {
  if (process.env.NODE_ENV === "production") throw new Error("This local administrator command cannot run in production.");
  if (process.env.DATA_SOURCE !== "postgres") throw new Error("Set DATA_SOURCE=postgres and a local DATABASE_URL before using this command.");
  let database: URL;
  try { database = new URL(process.env.DATABASE_URL || ""); } catch { throw new Error("A valid local DATABASE_URL is required."); }
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(database.hostname)) throw new Error("Administrator CLI commands are restricted to loopback database connections.");
}

export async function ask(question: string): Promise<string> {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try { return (await rl.question(question)).trim(); } finally { rl.close(); }
}

export async function askHidden(question: string): Promise<string> {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") throw new Error("Administrator credential commands require an interactive terminal.");
  stdout.write(question);
  stdin.setRawMode(true); stdin.resume(); stdin.setEncoding("utf8");
  return new Promise((resolve, reject) => {
    let value = "";
    const finish = (error?: Error) => {
      stdin.setRawMode(false); stdin.pause(); stdin.removeListener("data", onData); stdout.write("\n");
      error ? reject(error) : resolve(value);
    };
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\u0003") { finish(new Error("Cancelled.")); return; }
        if (char === "\r" || char === "\n") { finish(); return; }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    };
    stdin.on("data", onData);
  });
}
