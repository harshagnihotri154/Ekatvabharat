// Explicit local mode keeps the existing cloud .env configuration intact.
if (process.env.NODE_ENV === "production") throw new Error("Local API mode cannot run in production.");
process.env.MONGODB_URI = "mongodb://127.0.0.1:27018/?replicaSet=ebf-local";
process.env.MONGODB_DB_NAME = "ekatvabharat_local";
process.env.APP_ORIGINS = "http://127.0.0.1:3000,http://localhost:3000";
process.env.HOST = "127.0.0.1";
process.env.PORT = "4001";
// Local form verification queues notifications without sending real email/payments.
process.env.SMTP_HOST = "";
process.env.RAZORPAY_KEY_ID = "";
process.env.RAZORPAY_KEY_SECRET = "";
process.env.DONATIONS_LIVE_APPROVED = "false";
await import("../server/index.mjs");
