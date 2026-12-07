import { openDatabase } from "./database.mjs";
import { createApp } from "./app.mjs";

let application;
let connection;
async function getApplication() {
  if (!application) {
    application = (async () => {
      const env = {
        ...process.env,
        APP_ORIGINS: process.env.APP_ORIGINS || "https://www.ekatvabharatfoundation.com,https://ekatvabharatfoundation.com,https://ekatvabharat.vercel.app",
      };
      const db = await openDatabase(env.MONGODB_URI, env.MONGODB_DB_NAME || "ekatvabharat");
      connection = db;
      // These functions handle enquiries and staff review only. Payment processing
      // and background email delivery remain with the always-running API service.
      return createApp({ db, gateway: { enabled: false, mode: "disabled" }, env }).app;
    })().catch(error => {
      application = undefined; // A corrected configuration can recover on the next request.
      throw error;
    });
  }
  return application;
}

export function createVercelHandler(path) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      const app = await getApplication();
      // Keep Express routing independent of the platform's internal route URL.
      const url = new URL(req.url, "http://localhost");
      const route = typeof path === "function" ? path(req, url) : path;
      req.url = route + url.search;
      app(req, res);
    } catch (error) {
      console.error("Enquiry API initialization failed:", error.name);
      res.statusCode = 503;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "The enquiry service is temporarily unavailable. Please contact the foundation directly." }));
    }
  };
}

// Used by isolated integration checks; production reuses the warm connection.
export async function closeVercelDatabase() {
  await connection?.close();
  connection = undefined;
  application = undefined;
}
