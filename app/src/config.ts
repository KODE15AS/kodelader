import "dotenv/config";
import { readFileSync } from "node:fs";

function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Mangler miljøvariabel ${name}`);
  return v;
}

// Bitvordr leverer hemmeligheter som filer. <NAVN>_FIL peker på fila;
// uten den leses <NAVN> fra miljøet. En fil som mangler er en feil.
function hemmelighet(name: string, fallback = ""): string {
  const sti = process.env[`${name}_FIL`]?.trim();
  if (sti) return readFileSync(sti, "utf8").trim();
  return process.env[name] ?? fallback;
}

export const config = {
  // Aktiv betalingsleverandør: "vipps" (MobilePay ePayment, direkte) eller "nexi"
  // (Nets Easy — beholdt som mulig fremtidig kortkanal). Se docs/vipps-mobilepay/.
  paymentProvider: req("PAYMENT_PROVIDER", "nexi"),
  nexiApiBase: req("NEXI_API_BASE", "https://test.api.dibspayment.eu"),
  nexiSecretKey: hemmelighet("NEXI_SECRET_KEY"),
  nexiCheckoutKey: hemmelighet("NEXI_CHECKOUT_KEY"),
  vippsApiBase: req("VIPPS_API_BASE", "https://apitest.vipps.no"),
  vippsClientId: hemmelighet("VIPPS_CLIENT_ID"),
  vippsClientSecret: hemmelighet("VIPPS_CLIENT_SECRET"),
  vippsSubscriptionKey: hemmelighet("VIPPS_SUBSCRIPTION_KEY"),
  vippsMsn: req("VIPPS_MSN", ""),
  // Fås ved webhook-registrering (POST /webhooks/v1/webhooks) — vises kun én gang
  vippsWebhookSecret: hemmelighet("VIPPS_WEBHOOK_SECRET"),
  webhookAuth: hemmelighet("WEBHOOK_AUTH", "kodelader-dev-secret"),
  baseUrl: req("BASE_URL", "http://localhost:8096").replace(/\/$/, ""),
  publicPort: parseInt(req("PUBLIC_PORT", "8096"), 10),
  adminPort: parseInt(req("ADMIN_PORT", "8097"), 10),
  dbPath: req("DB_PATH", "./data/kodelader.sqlite"),
  sms: {
    token: hemmelighet("GATEWAYAPI_TOKEN"),
    sender: process.env.SMS_SENDER ?? "KODE15" // maks 11 tegn, ingen spesialtegn
  },
  isLive(): boolean {
    return this.paymentProvider === "vipps"
      ? !this.vippsApiBase.includes("apitest")
      : !this.nexiApiBase.includes("test.");
  },
  activeApiBase(): string {
    return this.paymentProvider === "vipps" ? this.vippsApiBase : this.nexiApiBase;
  }
};
