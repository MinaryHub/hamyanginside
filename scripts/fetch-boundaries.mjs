import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const py = existsSync("/tmp/duckdb-venv/bin/python")
  ? "/tmp/duckdb-venv/bin/python"
  : "python3";

execFileSync(py, [join(root, "scripts/fetch-boundaries.py")], {
  stdio: "inherit",
});
