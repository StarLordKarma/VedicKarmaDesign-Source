# Shared-checkout deployment gate

Latest status: production migration and PR12 application promotion completed successfully on 5 December 2026. Exact main: 3e3a4b95819e41d06b96edc173e1e6332b2bd246. Migration job f82053e8-fe99-4c20-9130-f177aaa96474 exited0 at12:32:37UTC; actual schema check confirmed MySQL8.4.11,42 migration records, new shopOrderId and6shop tables. Application glad-mine-482 was promoted afterwards at12:36UTC, deployment vedic-karma-app-64fd577997. All62 read-only live checks passed. The same image was observed Running1/1 without restarts on7December. Main CI47519964347 and corresponding-source publication47519964187 passed. Unconditional app CD remains off; future publication requires explicit verified promotion. Paid inventory and SHOP_CHECKOUT_ENABLED remain closed independently of this infrastructure release.

The sections below retain historical pre-release checkpoints, not the current production status. The native backup recovery was rehearsed successfully on isolated local MySQL8.4.11 without overwriting production:37 source tables,35 unchanged non-ledger/journal tables, migration journal41→42 and six empty shop tables. Private receipt and backup metadata stay outside Git; no customer dump or credentials are published.

## Observed deployment dependency

The existing reading-payment code in server/db.ts selects verifiedPaymentClaims through the expanded Drizzle schema, including the new shopOrderId column. Deploying the new application against the old claim table can therefore break existing reading confirmations even when shop checkout is disabled. Readiness SELECT1 alone cannot detect this mismatch.

The repository Docker entrypoint starts the app; server/migrate.ts runs migration separately. Previous GitHub Northflank build-success statuses are not evidence that migration0041 ran, nor that an app promotion waits for it. On 5December2026 the owner completed browser sign-in. The live application was verified at a74ec0a and the MySQL addon at8.4.11. The service used unconditional continuous deployment from main; CD was switched OFF and the existing app remained running. CI remains enabled. No password was read, submitted or saved.

## Required release receipt

Record non-secret evidence of each step in this document or an attached private operations record; never publish dump contents, database credentials or private backup URLs.

1. Confirm the current main SHA and actual app image, MySQL version and applied migration journal. Stop automatic app promotion or verify an enforced successful-migration dependency before merging. Do not rely on two independent builds happening in the right order.
2. Produce a fresh consistent backup with an exact checksum, creation time, storage location/access controls and off-site recovery copy. Verify a restore into a NEW dedicated verification database, then check representative table/row counts and reading-payment claims. A gzip checksum alone does not establish a successful database dump or restore.
3. Run migration0041 against that restored database, including existing claim backfill and conflict preflight. Conflicting owners require investigation; do not delete claims or arbitrarily choose a winner. Preserve the backup and record outcomes.
4. Apply the same reviewed migration to the intended production database while app promotion is held. Inspect actual successful job execution, migration journal, expanded claim schema/check constraint and new tables. MySQL DDL is not transactional; if interrupted, inspect the precise partial outcome before any retry.
5. Promote the exact CI-green application only after step4 succeeds. Verify the existing reading-payment query against the expanded schema, health/readiness and all four storefront/free-guide routes. Do not create a real financial transaction as a substitute for these checks.
6. Retain the expanded schema on an application rollback; do not shrink nullable claim ownership after shop claims exist. Keep paid catalog empty and shop checkout disabled until separate seller/content/provider/file-delivery activation gates pass.

## Backup script correction

The previous POSIX shell pipelines could hide a failed mysqldump or gzip behind the last command's success. The corrected scripts execute and check each producer separately. Backup publication requires a nonempty dump and valid gzip; unique paths avoid overwriting an earlier archive. Restore verifies the checksum for the exact archive, decompresses fully before any database call, restricts targets to karma_restore_* and uses CREATE DATABASE without IF NOT EXISTS. An existing database is refused; a failed newly created verification database is retained for inspection rather than automatically dropped.

Twelve local tests use fake database clients and synthetic SQL to check dump/compression/import failures, truncated archives with matching checksums, modified archives, target restrictions and existing-database refusal. A further actual MySQL8 round trip used one synthetic row in the task-only localhost VM: backup, restore into a uniquely new database, exact restored row and refusal to overwrite that existing target all passed; both task-created databases were then removed. Neither result is a rehearsal of the actual production backup or its recovery procedure.

## Current evidence

Checkout commit590dcba passed all four branch CI jobs in run47511000848, including actual disposable MySQL migration/integration and isolated Chromium checkout acceptance. Backup correction commit4637d1b passed the unit/type/build, database and container jobs; the full sandbox job was still in progress at this checkpoint. The latest head must have all checks green before promotion. The previous published main remains a74ec0a66cbebeaaa7fbbe7a04850799468129a4. No production migration, backup, restore or application promotion for PR12 has been performed.

Local Docker builds also exclude .private/ and work/ so private merchant setup, paid product masters and research do not enter the application image through COPY. These exclusions complement Git ignores; they do not depend on them.

## Northflank inspection on 5 December 2026

A new managed disk backup before-digital-shop-2026-12-05 completed successfully:6.00GB, MySQL8.4.11, start11:50:46UTC, finish11:51:30UTC. The prior visible snapshots were5November and21October. The new snapshot has no restore history yet. Its managed backup UI does not expose a dump checksum or disk-backup logs; do not describe it as a tested logical dump or off-site recovery copy.

The observed Restore action overwrites/restarts the current production addon. That dialog was cancelled without restoring. An ambiguous adjacent coordinate click was rejected by automatic approval review; no retry or indirect execution of that action was performed. Read-only inspection and other safe work continued. A separate recovery rehearsal remains required before migration; do not satisfy that requirement by overwriting production.

GitHub runs47512774621 and47512778585 completed all four jobs successfully at head3cfe255. The database-integration job is now updated to MySQL8.4 to cover the actual hosted series; existing Compose acceptance retains MySQL8.0. That new head requires a fresh CI receipt before publication.

## Recovery acceptance completed before production migration

The owner permitted a test copy only if free. The cloud creation form explicitly reported the free-project limit of one addon and required an upgrade for another; no cloud clone was created, no plan was changed, and no paid resource was ordered. The earlier automatic-review rejection of Duplicate addon was followed by an explicit owner decision and safe read-only form inspection.

A native gzip dump was instead created in the existing free addon: before-digital-shop-native-2026-12-05,200038bytes compressed, MySQL8.4.11, start12:04:34UTC, finish12:05:20UTC. It was downloaded through the authenticated UI, moved from Downloads into the ignored private backup directory, restricted to mode0600 (directory0700), decompressed and verified. Neither the dump, customer records, database credentials nor private download URL are committed or printed. The retained local copy is separate from the hosting provider; it is not a claim that a managed cross-provider backup service was configured.

The actual dump was restored into a new isolated local MySQL8.4.11 instance. Only the CREATE DATABASE/USE target was renamed for isolation; application row values were unchanged. The database and review process shared an internal-only Docker network, had no personal-directory mounts, and started no website workers, email or payment transport. Migration0041 passed against this real restored data:37source tables,35existing tables outside the claim ledger/migration journal unchanged by row digests, journal41->42, six empty new shop tables, valid exclusive claim ownership and a successful legacy selection of the expanded ledger. No production SQL was run for this rehearsal.

GitHub runs47516965852 and47516969006 completed all four jobs at f438221. Their database service used the8.4image tag (resolved8.4.13); this is additional series-level coverage, distinct from the exact8.4.11 restored-backup rehearsal. Earlier real-MySQL8.0 and Compose coverage remains recorded separately.

The existing free migration job was inspected: manual only, run on image change Never, retry limit0, command node dist/migrate.js. Its selected build was an older3f6dc4c image; never press Run without first selecting the exact new reviewed build. Both CI builds and a deployed job image must be distinguished from an actual successful run. Application CD remains OFF and the live app remains a74ec0a until the migration is verified and the exact app image is explicitly promoted.
