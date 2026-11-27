import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundleRoot = join(root, ".next", "static");

function looksLikePrivilegedCredential(value) {
  if (/^sb_secret_/i.test(value)) return true;

  const [header, payload, signature] = value.split(".");
  if (!header || !payload || !signature) return false;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return claims.role === "service_role";
  } catch {
    return false;
  }
}

function collectFiles(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? collectFiles(path) : [path];
  });
}

function parsePrivateEnvironmentValues(file) {
  try {
    return readFileSync(file, "utf8")
      .split(/\r?\n/)
      .flatMap((line) => {
        const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
        if (!match) return [];

        let value = match[2].trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        } else {
          value = value.replace(/\s+#.*$/, "");
        }
        const isPrivateName =
          !match[1].startsWith("NEXT_PUBLIC_") &&
          /(?:SECRET|PASSWORD|PASSWD|TOKEN|PRIVATE_KEY|SERVICE_ROLE_KEY|DATABASE_URL|API_KEY)/i.test(match[1]);
        return value.length >= 8 && (isPrivateName || looksLikePrivilegedCredential(value))
          ? [{ name: match[1], value }]
          : [];
      });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

const secretValues = [
  ...parsePrivateEnvironmentValues(join(root, ".env")),
  ...parsePrivateEnvironmentValues(join(root, "backend", ".env")),
  ...Object.entries(process.env)
    .filter(([name, value]) =>
      value &&
      ((!name.startsWith("NEXT_PUBLIC_") &&
        /(?:SECRET|PASSWORD|PASSWD|TOKEN|PRIVATE_KEY|SERVICE_ROLE_KEY|DATABASE_URL|API_KEY)/i.test(name)) ||
        looksLikePrivilegedCredential(value)),
    )
    .map(([name, value]) => ({ name, value })),
];

let files;
try {
  files = collectFiles(bundleRoot);
} catch (error) {
  if (error.code === "ENOENT") {
    throw new Error("Client bundles are missing. Run npm run build first.");
  }
  throw error;
}

const leaked = [];
const privateMarkers = [
  "DJ_SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "sb_secret_",
];
for (const file of files) {
  const contents = readFileSync(file, "utf8");
  for (const marker of privateMarkers) {
    if (contents.includes(marker)) leaked.push({ file, name: "privileged-key marker" });
  }
  for (const secret of secretValues) {
    if (contents.includes(secret.value)) leaked.push({ file, name: secret.name });
  }
}

if (leaked.length > 0) {
  const locations = leaked.map(({ file, name }) => `${relative(root, file)} (${name})`);
  throw new Error(`Private environment values were found in browser bundles: ${locations.join(", ")}`);
}

console.log(`Client bundle secret scan passed (${files.length} assets inspected).`);
