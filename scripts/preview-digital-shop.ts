import express from "express";
import { registerDigitalShop } from "../server/digital-shop";

// Review-only server: no database, payment workers, credentials or email adapters.
if (process.env.NODE_ENV === "production" || process.env.DEPLOYMENT_MODE === "independent") {
  throw new Error("Use this preview only in a local development environment.");
}
const port = Number(process.env.SHOP_PREVIEW_PORT || "4317");
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid preview port");
// Optional draft preview is opt-in. The public storefront is available by default.
const app = express();
app.disable("x-powered-by");
registerDigitalShop(app);
app.use((_req, res) => res.status(404).send("Shop preview only; other site routes are not served here."));
app.listen(port, "127.0.0.1", () => {
  console.log(`Local shop preview: http://127.0.0.1:${port}/shop?lang=en`);
  console.log("No payments. Approved free guide downloads are available; home/free-reading links require the full application.");
});
