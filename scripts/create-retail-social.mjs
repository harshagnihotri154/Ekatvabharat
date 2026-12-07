import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
// Text-only campaign artwork: no seat count and no expiry-sensitive admission claim.
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;background:#102e42;color:#fff;font-family:Arial,sans-serif;padding:54px 66px;height:630px;border:12px solid #d3ad57}
    .brand{font-size:19px;letter-spacing:1px;color:#f3ce7f}.label{margin:40px 0 18px;font-size:18px;letter-spacing:3px;color:#f3ce7f}
    h1{font-size:69px;line-height:1.04;letter-spacing:-2px;margin:0 0 24px;max-width:1000px}h1 span{color:#f3ce7f}p{font-size:26px;margin:0 0 36px}.contact{border-top:1px solid #738593;padding-top:25px;font-size:24px;display:flex;justify-content:space-between}.contact strong{color:#f3ce7f}
    </style><div class="brand">BHARAT INSTITUTE OF MANAGEMENT × EKATVABHARAT FOUNDATION</div><div class="label">FREE COURSE · CSR INITIATIVE</div><h1>Retail Management.<br><span>Your next step starts here.</span></h1><p>1 month &nbsp; / &nbsp; Ages 18–30 &nbsp; / &nbsp; Pune</p><div class="contact"><span>Enquire on WhatsApp or call</span><strong>+91 99706 67166</strong></div></html>`);
  await mkdir("public/media", { recursive: true });
  await page.screenshot({ path: "public/media/retail-management-social.png" });
} finally { await browser.close(); }
