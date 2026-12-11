import { registerShopAssets } from "../shop-assets";
import { registerShopLegalRoutes } from "../shop-legal";
import { registerShopSalesRoutes } from "../shop-sales";
import { registerShopRoutes } from "../shop-routes";
import { startShopWorker } from "../shop-delivery";
import {registerOrderMailRoutes} from '../order-mail-routes';
import {startOrderMailWorker} from '../order-mail-flow';
import { registerManualRiskPayRoutes } from '../payments/riskpay-manual-routes';
import {registerSocialPublisher} from '../social-publisher/routes';
import { registerCardSandboxRoutes } from "../payments/card-sandbox-routes";
import {registerAudienceCollection} from '../control-room';
import{requestBoundaries}from'../request-boundaries';
import{createRateLimit}from'../observability';
import {registerReadingSite}from'../reading-site';
import { registerDigitalShop } from '../digital-shop';
import {registerReadingGuides} from '../reading-guides';
import {startKnowledgeUpdates}from'../knowledge/updates';
import { registerDirectPaymentRoutes, startDirectPaymentWorker } from "../direct-payment-routes";
import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic } from "./static";
import { registerNowPaymentsWebhook } from "../nowpayments.webhook";
import { registerHeleketWebhook } from "../payments/heleket-webhook";
import { registerPayCryptoWebhook } from "../payments/paycrypto-webhook";
import { cleanupReceiptFilesHandler } from "../receipt-retention";
import { evaluateSlaHandler } from "../sla-retention";
import { cleanupPaymentTestLabRunsHandler } from "../payment-test-retention";
import {
  requestObservabilityMiddleware,
  trpcRateLimitMiddleware,
} from "../observability";
import { healthHandler, readinessHandler } from "../health";
import { scheduledTaskGuard } from "./scheduledAuth";
import { registerOidcRoutes } from "./oidc";
import { registerOwnerWalletAuth } from "./owner-wallet-auth";
import {
  independentConfigurationErrors,
  sandboxConfigurationErrors,
} from "./configuration";
import { registerClientReportDownload } from "../client-report-download";
import { registerSandboxAuthRoutes } from "./sandbox-auth";
import { applicationSecurityHeaders, crossSiteWriteGuard } from "./security";
import { registerSearchRoutes, searchIndexingHeaders } from "./seo";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const errors = [
    ...independentConfigurationErrors(),
    ...sandboxConfigurationErrors(),
  ];
  if (errors.length)
    throw new Error(
      `Independent deployment configuration: ${errors.join("; ")}`
    );
  const app = express();
  app.set(
    "trust proxy",
    process.env.TRUST_PROXY_HOPS ? Number(process.env.TRUST_PROXY_HOPS) : false
  );
  app.use(requestObservabilityMiddleware);
  app.use(applicationSecurityHeaders);
  app.use(searchIndexingHeaders);
  registerSearchRoutes(app);
  app.use(crossSiteWriteGuard);
  // Owner/raw PDF authentication must precede generic body parsing and the shop catchall.
  registerShopAssets(app);
  const server = createServer(app);
  // Reject abusive requests before reading and allocating their bodies.
  app.use("/api/trpc",trpcRateLimitMiddleware);
  app.use("/api/direct-payment",createRateLimit({name:"wallet-payments",windowMs:60000,max:30}));
  app.use(requestBoundaries());
  app.get("/health", healthHandler);
  app.get("/ready", readinessHandler);
  registerDirectPaymentRoutes(app);
  startDirectPaymentWorker();
  startKnowledgeUpdates();
  registerSocialPublisher(app);
  registerAudienceCollection(app);
  registerReadingGuides(app);
  registerReadingSite(app);
  registerShopRoutes(app);
  registerShopLegalRoutes(app);
  registerShopSalesRoutes(app);
  registerDigitalShop(app);
  startShopWorker();
  registerCardSandboxRoutes(app);
  registerManualRiskPayRoutes(app);
  startOrderMailWorker();
  registerOrderMailRoutes(app);
  registerNowPaymentsWebhook(app);
  registerHeleketWebhook(app);
  registerPayCryptoWebhook(app);
  registerStorageProxy(app);
  registerClientReportDownload(app);
  registerSandboxAuthRoutes(app);
  registerOAuthRoutes(app);
  registerOidcRoutes(app);
  registerOwnerWalletAuth(app);
  app.post(
    "/api/scheduled/cleanup-receipts",
    scheduledTaskGuard,
    cleanupReceiptFilesHandler
  );
  app.post(
    "/api/scheduled/evaluate-sla",
    scheduledTaskGuard,
    evaluateSlaHandler
  );
  app.post(
    "/api/scheduled/cleanup-payment-test-lab",
    scheduledTaskGuard,
    cleanupPaymentTestLabRunsHandler
  );
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      maxBatchSize:20,
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    const { setupVite } = await import("./vite");
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port =
    process.env.NODE_ENV === "development"
      ? await findAvailablePort(preferredPort)
      : preferredPort;

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(
    port,
    process.env.NODE_ENV === "development" ? "127.0.0.1" : "0.0.0.0",
    () => {
      console.log(`Server running on http://localhost:${port}/`);
    }
  );
}

startServer().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
