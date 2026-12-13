import fs from "node:fs";
import path from "node:path";

const SECRET_PATTERNS = [
  /sk-[a-zA-Z0-9]{24,}/g,
  /AKIA[0-9A-Z]{16}/g,
  /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/g,
  /postgres(?:ql)?:\/\/[^:\s]+:[^@\s]+@(?!localhost|postgres)/gi,
];

const IGNORE_DIRS = new Set(["node_modules", ".git", ".next", "dist", "coverage"]);

function scanDirectory(dir, violations = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      scanDirectory(fullPath, violations);
    } else if (entry.isFile()) {
      if (entry.name === ".env" || entry.name === ".env.local") {
        violations.push(`Blocked environment file detected: ${fullPath}`);
        continue;
      }
      if (!/\.(js|ts|tsx|py|json|yml|yaml|md|sql|env\.example)$/i.test(entry.name)) {
        continue;
      }
      const content = fs.readFileSync(fullPath, "utf8");
      for (const rx of SECRET_PATTERNS) {
        if (rx.test(content)) {
          violations.push(`Potential secret pattern matched in ${fullPath}`);
        }
      }
    }
  }
  return violations;
}

const found = scanDirectory(process.cwd());
if (found.length > 0) {
  console.error("Git Governance Check FAILED:");
  found.forEach((v) => console.error(" -", v));
  process.exit(1);
}

console.log("Git Governance Check PASSED: Zero leaked secrets or unignored .env files.");