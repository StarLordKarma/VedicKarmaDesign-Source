-- Preflight is deliberately before permanent DDL. Conflicting historical owners
-- abort migration instead of choosing one claimant or rewriting ownership.
CREATE TEMPORARY TABLE `shop_claim_preflight` (
 `paymentId` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
 `bookingId` int NOT NULL
);
--> statement-breakpoint
INSERT INTO `shop_claim_preflight` (`paymentId`,`bookingId`)
SELECT `paymentId`,`bookingId` FROM (
 SELECT LOWER(`paymentId`) AS `paymentId`,`bookingId` FROM `verified_payment_claims`
 UNION
 SELECT LOWER(`paymentId`) AS `paymentId`,`id` AS `bookingId` FROM `booking_requests`
 WHERE LOWER(`paymentStatus`) IN ('confirmed','finished','paid','paid_over','payment_done')
 AND LOWER(`paymentId`) REGEXP '^0x[0-9a-f]+:(0x)?[0-9a-f]{64}(:0x[0-9a-f]+)?$'
) AS `historical_claims`;
--> statement-breakpoint
UPDATE `verified_payment_claims` SET `paymentId`=LOWER(`paymentId`);
--> statement-breakpoint
INSERT INTO `verified_payment_claims` (`paymentId`,`bookingId`)
SELECT `paymentId`,`bookingId` FROM `shop_claim_preflight`
ON DUPLICATE KEY UPDATE `paymentId`=VALUES(`paymentId`);
--> statement-breakpoint
DROP TEMPORARY TABLE `shop_claim_preflight`;
--> statement-breakpoint
ALTER TABLE `verified_payment_claims`
 MODIFY COLUMN `bookingId` int NULL,
 ADD COLUMN `shopOrderId` varchar(36) NULL,
 ADD INDEX `verified_payment_claims_shop_idx` (`shopOrderId`),
 ADD CONSTRAINT `verified_payment_claims_one_subject` CHECK (
  (`bookingId` IS NOT NULL AND `shopOrderId` IS NULL) OR
  (`bookingId` IS NULL AND `shopOrderId` IS NOT NULL)
 );
--> statement-breakpoint
CREATE TABLE `shop_orders` (
 `id` varchar(36) NOT NULL PRIMARY KEY, `requestKey` varchar(64) NOT NULL,
 `sku` varchar(96) NOT NULL, `edition` varchar(40) NOT NULL,
 `format` enum('audio','pdf','ebook','journal','calendar','bundle') NOT NULL,
 `locale` varchar(2) NOT NULL, `contentLocale` varchar(2) NOT NULL,
 `buyerEmail` varchar(320) NOT NULL, `priceCents` int NOT NULL, `currency` varchar(3) NOT NULL,
 `assetManifestJson` text NOT NULL, `termsSnapshotJson` text NOT NULL,
 `identityHash` varchar(64) NOT NULL, `orderTokenHash` varchar(64) NOT NULL,
 `state` enum('preparing','waiting','paid','manual_review','failed','expired','revoked','refunded') NOT NULL DEFAULT 'preparing',
 `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
 `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 `expiresAt` timestamp NOT NULL,
 UNIQUE KEY `shop_order_request_unique` (`requestKey`),
 UNIQUE KEY `shop_order_token_unique` (`orderTokenHash`)
);
--> statement-breakpoint
CREATE TABLE `shop_payments` (
 `id` varchar(36) NOT NULL PRIMARY KEY, `orderId` varchar(36) NOT NULL,
 `provider` enum('direct','riskpay') NOT NULL,
 `method` enum('crypto','card','apple_pay','google_pay') NOT NULL,
 `providerReference` varchar(128), `invoiceUrl` text, `intentId` varchar(64), `intentJson` text,
 `identityHash` varchar(64) NOT NULL,
 `state` enum('preparing','waiting','received_review','paid','manual_review','failed','expired','revoked','refunded') NOT NULL DEFAULT 'preparing',
 `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
 `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 `expiresAt` timestamp NOT NULL,
 UNIQUE KEY `shop_payment_order_unique` (`orderId`),
 UNIQUE KEY `shop_payment_intent_unique` (`intentId`),
 CONSTRAINT `shop_payments_orderId_shop_orders_id_fk` FOREIGN KEY (`orderId`) REFERENCES `shop_orders` (`id`)
);
--> statement-breakpoint
CREATE TABLE `shop_wallet_bindings` (
 `paymentId` varchar(36) NOT NULL PRIMARY KEY, `intentId` varchar(64) NOT NULL,
 `network` varchar(24) NOT NULL, `payer` varchar(128) NOT NULL,
 `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY `shop_wallet_intent_unique` (`intentId`),
 CONSTRAINT `shop_wallet_bindings_paymentId_shop_payments_id_fk` FOREIGN KEY (`paymentId`) REFERENCES `shop_payments` (`id`)
);
--> statement-breakpoint
CREATE TABLE `shop_entitlements` (
 `orderId` varchar(36) NOT NULL PRIMARY KEY, `tokenHash` varchar(64) NOT NULL,
 `assetManifestJson` text NOT NULL, `state` enum('active','revoked') NOT NULL DEFAULT 'active',
 `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
 `expiresAt` timestamp NOT NULL, `revokedAt` timestamp NULL,
 UNIQUE KEY `shop_entitlement_token_unique` (`tokenHash`),
 CONSTRAINT `shop_entitlements_orderId_shop_orders_id_fk` FOREIGN KEY (`orderId`) REFERENCES `shop_orders` (`id`)
);
--> statement-breakpoint
CREATE TABLE `shop_delivery_outbox` (
 `orderId` varchar(36) NOT NULL PRIMARY KEY, `locale` varchar(2) NOT NULL,
 `recipient` varchar(320) NOT NULL, `payloadJson` text NOT NULL, `idempotencyKey` varchar(128) NOT NULL,
 `state` enum('pending','sending','accepted','failed','cancelled') NOT NULL DEFAULT 'pending',
 `attempts` int NOT NULL DEFAULT 0, `nextAttemptAt` timestamp NULL,
 `startedAt` timestamp NULL, `acceptedAt` timestamp NULL, `providerMessageId` varchar(256),
 `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
 `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY `shop_delivery_key_unique` (`idempotencyKey`),
 KEY `shop_delivery_pending_idx` (`state`,`nextAttemptAt`),
 CONSTRAINT `shop_delivery_outbox_orderId_shop_orders_id_fk` FOREIGN KEY (`orderId`) REFERENCES `shop_orders` (`id`)
);
--> statement-breakpoint
CREATE TABLE `shop_webhook_events` (
 `id` varchar(36) NOT NULL PRIMARY KEY, `provider` varchar(24) NOT NULL,
 `eventId` varchar(128) NOT NULL, `bodyHash` varchar(64) NOT NULL, `orderId` varchar(36) NOT NULL,
 `state` enum('verified','processed','rejected') NOT NULL,
 `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP, `processedAt` timestamp NULL,
 UNIQUE KEY `shop_webhook_event_unique` (`provider`,`eventId`),
 CONSTRAINT `shop_webhook_events_orderId_shop_orders_id_fk` FOREIGN KEY (`orderId`) REFERENCES `shop_orders` (`id`)
);
