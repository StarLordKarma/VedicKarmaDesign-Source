import { afterEach, describe, expect, it } from "vitest";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

// Only synthetic data and fake database clients; no socket or real credentials.
const roots: string[] = [];
afterEach(() =>
  roots
    .splice(0)
    .forEach(root => rmSync(root, { recursive: true, force: true }))
);
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "backup-script-test-"));
  roots.push(root);
  const bin = join(root, "bin");
  mkdirSync(bin);
  const log = join(root, "mysql.log");
  const realGzip = spawnSync("which", ["gzip"], {
    encoding: "utf8",
  }).stdout.trim();
  const commands = {
    mysqldump:
      'case "$TEST_MODE" in dump_fail) printf "partial SQL"; exit 7;; dump_empty) exit 0;; esac\nprintf "CREATE TABLE sample (id int);\\nINSERT INTO sample VALUES (1);\\n"',
    gzip: 'case "$TEST_MODE" in gzip_fail) exit 8;; esac\nexec "$REAL_GZIP" "$@"',
    mysql:
      'printf "%s\\n" "$*" >> "$TEST_LOG"\ncase "$*" in *--execute=*) [ "$TEST_MODE" != existing_database ] || exit 9;; *) cat > "$TEST_IMPORTED"; [ "$TEST_MODE" != import_fail ] || exit 10;; esac',
  };
  for (const [name, body] of Object.entries(commands)) {
    const p = join(bin, name);
    writeFileSync(p, `#!/bin/sh\nset -eu\n${body}\n`);
    chmodSync(p, 0o700);
  }
  const env = {
    PATH: `${bin}:${process.env.PATH}`,
    TMPDIR: root,
    DB_HOST: "invalid-fixture-no-network",
    DB_PORT: "1",
    DB_NAME: "synthetic_source",
    DB_USER: "fixture",
    DB_PASSWORD: "fixture-only",
    BACKUP_DIR: join(root, "backups"),
    TEST_MODE: "ok",
    REAL_GZIP: realGzip,
    TEST_LOG: log,
    TEST_IMPORTED: join(root, "imported.sql"),
  };
  function run(script: string, extra: Record<string, string> = {}) {
    return spawnSync("sh", [resolve("scripts", script)], {
      env: { ...env, ...extra },
      encoding: "utf8",
      timeout: 5000,
    });
  }
  function backup() {
    const result = run("backup-production.sh");
    expect(result.status).toBe(0);
    return join(
      env.BACKUP_DIR,
      readdirSync(env.BACKUP_DIR).find(n => n.endsWith(".sql.gz"))!
    );
  }
  function restore(archive: string, extra: Record<string, string> = {}) {
    return run("restore-db.sh", {
      RESTORE_FILE: archive,
      RESTORE_DATABASE: "karma_restore_fixture",
      RESTORE_CONFIRM: "RESTORE-INTO-NEW-DATABASE",
      ...extra,
    });
  }
  return { root, log, env, run, backup, restore };
}
describe("backup and restore failure boundaries", () => {
  it.each(["dump_fail", "dump_empty", "gzip_fail"])(
    "does not publish an archive after %s",
    mode => {
      const f = fixture();
      const r = f.run("backup-production.sh", { TEST_MODE: mode });
      expect(r.status).not.toBe(0);
      expect(r.stdout).not.toContain("Backup created");
      expect(readdirSync(f.env.BACKUP_DIR)).toEqual([]);
    }
  );
  it("round trips exact synthetic SQL and refuses IF NOT EXISTS", () => {
    const f = fixture();
    const archive = f.backup();
    const r = f.restore(archive);
    expect(r.status).toBe(0);
    expect(readFileSync(f.env.TEST_IMPORTED, "utf8")).toContain(
      "INSERT INTO sample VALUES (1)"
    );
    const log = readFileSync(f.log, "utf8");
    expect(log).toContain("CREATE DATABASE `karma_restore_fixture`");
    expect(log).not.toContain("IF NOT EXISTS");
    expect(readdirSync(f.root).some(n => n.startsWith("karma-restore."))).toBe(
      false
    );
  });
  it("refuses an existing database without importing or dropping it", () => {
    const f = fixture();
    const r = f.restore(f.backup(), { TEST_MODE: "existing_database" });
    expect(r.status).not.toBe(0);
    expect(existsSync(f.env.TEST_IMPORTED)).toBe(false);
    expect(readFileSync(f.log, "utf8")).not.toContain("DROP");
  });
  it("reports import failure and retains the new verification database", () => {
    const f = fixture();
    const r = f.restore(f.backup(), { TEST_MODE: "import_fail" });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("retained for inspection");
    expect(r.stdout).not.toContain("Restored into");
    expect(readFileSync(f.log, "utf8")).not.toContain("DROP");
  });
  it("rejects truncated gzip even when its checksum matches, before any database call", () => {
    const f = fixture();
    const a = f.backup();
    const bytes = readFileSync(a).subarray(0, 15);
    writeFileSync(a, bytes);
    writeFileSync(
      `${a}.sha256`,
      `${createHash("sha256").update(bytes).digest("hex")}  ${a.split("/").at(-1)}\n`
    );
    expect(f.restore(a).status).not.toBe(0);
    expect(existsSync(f.log)).toBe(false);
  });
  it("rejects checksum mutation before any database call", () => {
    const f = fixture();
    const a = f.backup();
    writeFileSync(a, "damaged");
    expect(f.restore(a).status).not.toBe(0);
    expect(existsSync(f.log)).toBe(false);
  });
  it.each(["synthetic_source", "vedic_production", "karma_restore_bad;DROP"])(
    "rejects unsafe restore target %s",
    name => {
      const f = fixture();
      expect(f.restore(f.backup(), { RESTORE_DATABASE: name }).status).not.toBe(
        0
      );
      expect(existsSync(f.log)).toBe(false);
    }
  );
  it("refuses a sidecar naming a different archive", () => {
    const f = fixture();
    const a = f.backup();
    const side = readFileSync(`${a}.sha256`, "utf8");
    writeFileSync(`${a}.sha256`, `${side.split(" ")[0]}  another.sql.gz\n`);
    expect(f.restore(a).status).not.toBe(0);
    expect(existsSync(f.log)).toBe(false);
  });
});
