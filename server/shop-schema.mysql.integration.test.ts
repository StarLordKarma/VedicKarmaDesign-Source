import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createConnection,
  createPool,
  type Connection,
  type Pool,
} from "mysql2/promise";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const enabled = process.env.RUN_SHOP_MYSQL_TESTS === "true";
const suite = enabled ? describe : describe.skip;
const migration = readFileSync("drizzle/0041_shop_checkout_core.sql", "utf8")
  .split("--> statement-breakpoint")
  .map(sql => sql.trim())
  .filter(Boolean);
let admin: Connection;
let source: URL;
const databases: string[] = [];
const chainClaim = (digit: string) => `0xa86a:0x${digit.repeat(64)}`;

async function isolated(): Promise<{
  connection: Connection;
  url: string;
  database: string;
}> {
  const database = `shop_migration_${randomUUID().replaceAll("-", "")}_test`;
  if (!/^shop_migration_[a-f0-9]{32}_test$/.test(database))
    throw Error("Unsafe test database name");
  await admin.query(
    `CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`
  );
  databases.push(database);
  const url = new URL(source);
  url.pathname = `/${database}`;
  const connection = await createConnection(url.href);
  await connection.query(
    "CREATE TABLE booking_requests (id int PRIMARY KEY, paymentId varchar(128), paymentStatus varchar(20))"
  );
  await connection.query(
    "CREATE TABLE verified_payment_claims (id int AUTO_INCREMENT PRIMARY KEY, paymentId varchar(128) NOT NULL, bookingId int NOT NULL, createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY verified_payment_claims_payment_unique(paymentId), KEY verified_payment_claims_booking_idx(bookingId))"
  );
  return { connection, url: url.href, database };
}
async function migrate(connection: Connection) {
  // Match Drizzle's single-connection execution. MySQL DDL is NOT transactional.
  for (const sql of migration) await connection.query(sql);
}

suite("shop schema migration on disposable MySQL", () => {
  beforeAll(async () => {
    source = new URL(process.env.DATABASE_URL || "");
    if (
      !["localhost", "127.0.0.1"].includes(source.hostname) ||
      !source.pathname.endsWith("_test")
    )
      throw Error(
        "Shop migration audit requires a local disposable _test database"
      );
    admin = await createConnection(source.href);
    const [rows] = await admin.query<any[]>("SELECT VERSION() AS version");
    if (!/^8\./.test(rows[0].version) || /mariadb/i.test(rows[0].version))
      throw Error("Audit requires MySQL8 with enforced CHECK constraints");
  });
  afterAll(async () => {
    if (!admin) return;
    for (const name of databases) {
      if (!/^shop_migration_[a-f0-9]{32}_test$/.test(name))
        throw Error("Unsafe cleanup target");
      await admin.query(`DROP DATABASE \`${name}\``);
    }
    await admin.end();
  });

  it("backfills canonical historical claims and keeps legacy writers compatible", async () => {
    const { connection: c } = await isolated();
    try {
      const a = chainClaim("a"),
        b = chainClaim("b");
      await c.query(
        "INSERT INTO booking_requests VALUES (1,?,'confirmed'),(2,?,'finished'),(3,?,'waiting'),(4,?,'paid')",
        [a.toUpperCase(), b, chainClaim("c"), chainClaim("d") + ":0x1"]
      );
      await c.query(
        "INSERT INTO verified_payment_claims(paymentId,bookingId) VALUES (?,1)",
        [a]
      );
      await migrate(c);
      const [claims] = await c.query<any[]>(
        "SELECT paymentId,bookingId,shopOrderId FROM verified_payment_claims ORDER BY bookingId"
      );
      expect(claims).toEqual([
        { paymentId: a, bookingId: 1, shopOrderId: null },
        { paymentId: b, bookingId: 2, shopOrderId: null },
        {
          paymentId: chainClaim("d") + ":0x1",
          bookingId: 4,
          shopOrderId: null,
        },
      ]);
      await c.query(
        "INSERT INTO verified_payment_claims(paymentId,bookingId) VALUES (?,3)",
        [chainClaim("d")]
      );
      await c.query(
        "INSERT INTO verified_payment_claims(paymentId,shopOrderId) VALUES (?,?)",
        [chainClaim("e"), randomUUID()]
      );
      const [tables] = await c.query<any[]>("SHOW TABLES LIKE 'shop_%'");
      expect(tables).toHaveLength(6);
    } finally {
      await c.end();
    }
  });

  it("stops conflicting historical owners before permanent schema/data mutation", async () => {
    const { connection: c } = await isolated();
    try {
      const claim = chainClaim("a");
      await c.query(
        "INSERT INTO booking_requests VALUES (1,?,'paid'),(2,?,'confirmed')",
        [claim, claim.toUpperCase()]
      );
      await c.query(
        "INSERT INTO verified_payment_claims(paymentId,bookingId) VALUES (?,1)",
        [claim.toUpperCase()]
      );
      await expect(migrate(c)).rejects.toMatchObject({ code: "ER_DUP_ENTRY" });
      const [columns] = await c.query<any[]>(
        "SHOW COLUMNS FROM verified_payment_claims LIKE 'shopOrderId'"
      );
      expect(columns).toHaveLength(0);
      const [claims] = await c.query<any[]>(
        "SELECT paymentId,bookingId FROM verified_payment_claims"
      );
      expect(claims).toEqual([
        { paymentId: claim.toUpperCase(), bookingId: 1 },
      ]);
      const [tables] = await c.query<any[]>("SHOW TABLES LIKE 'shop_orders'");
      expect(tables).toHaveLength(0);
    } finally {
      await c.end();
    }
  });

  it("enforces exactly one subject and rejects cross-reading/shop reuse", async () => {
    const { connection: c } = await isolated();
    try {
      await migrate(c);
      await expect(
        c.query("INSERT INTO verified_payment_claims(paymentId) VALUES (?)", [
          chainClaim("a"),
        ])
      ).rejects.toMatchObject({ code: "ER_CHECK_CONSTRAINT_VIOLATED" });
      await expect(
        c.query(
          "INSERT INTO verified_payment_claims(paymentId,bookingId,shopOrderId) VALUES (?,1,?)",
          [chainClaim("a"), randomUUID()]
        )
      ).rejects.toMatchObject({ code: "ER_CHECK_CONSTRAINT_VIOLATED" });
      await c.query(
        "INSERT INTO verified_payment_claims(paymentId,bookingId) VALUES (?,1)",
        [chainClaim("b")]
      );
      await expect(
        c.query(
          "INSERT INTO verified_payment_claims(paymentId,shopOrderId) VALUES (?,?)",
          [chainClaim("b"), randomUUID()]
        )
      ).rejects.toMatchObject({ code: "ER_DUP_ENTRY" });
      const shopId = randomUUID();
      await c.query(
        "INSERT INTO verified_payment_claims(paymentId,shopOrderId) VALUES (?,?)",
        [chainClaim("c"), shopId]
      );
      // Legacy callback uses a no-op duplicate write followed by strict owner read.
      await c.query(
        "INSERT INTO verified_payment_claims(paymentId,bookingId) VALUES (?,2) ON DUPLICATE KEY UPDATE paymentId=VALUES(paymentId)",
        [chainClaim("c")]
      );
      const [legacyRead] = await c.query<any[]>(
        "SELECT bookingId,shopOrderId FROM verified_payment_claims WHERE paymentId=?",
        [chainClaim("c")]
      );
      expect(legacyRead[0]).toEqual({ bookingId: null, shopOrderId: shopId });
      expect(legacyRead[0].bookingId !== 2).toBe(true);
      await expect(
        c.query(
          "INSERT INTO verified_payment_claims(paymentId,bookingId) VALUES (?,2)",
          [chainClaim("c")]
        )
      ).rejects.toMatchObject({ code: "ER_DUP_ENTRY" });
    } finally {
      await c.end();
    }
  });

  it("allows exactly one durable claimant in concurrent reading/shop inserts", async () => {
    const { connection: c, url } = await isolated();
    let pool: Pool | undefined;
    try {
      await migrate(c);
      pool = createPool({ uri: url, connectionLimit: 8 });
      const paymentId = chainClaim("f");
      const results = await Promise.allSettled(
        Array.from({ length: 32 }, (_, i) =>
          i % 2
            ? pool!.query(
                "INSERT INTO verified_payment_claims(paymentId,bookingId) VALUES (?,?)",
                [paymentId, i + 1]
              )
            : pool!.query(
                "INSERT INTO verified_payment_claims(paymentId,shopOrderId) VALUES (?,?)",
                [paymentId, randomUUID()]
              )
        )
      );
      expect(
        results.filter(result => result.status === "fulfilled")
      ).toHaveLength(1);
      expect(
        results
          .filter(result => result.status === "rejected")
          .every(
            result =>
              (result as PromiseRejectedResult).reason.code === "ER_DUP_ENTRY"
          )
      ).toBe(true);
      const [claims] = await c.query<any[]>(
        "SELECT bookingId,shopOrderId FROM verified_payment_claims WHERE paymentId=?",
        [paymentId]
      );
      expect(claims).toHaveLength(1);
      expect(
        (claims[0].bookingId === null) !== (claims[0].shopOrderId === null)
      ).toBe(true);
    } finally {
      await pool?.end();
      await c.end();
    }
  }, 30_000);
});
