import { createVercelHandler } from "../../../server/vercel.mjs";
export default createVercelHandler((req, url) => {
  const id = req.query?.id || url.pathname.split("/").pop();
  return `/api/admin/enquiries/${encodeURIComponent(String(id))}`;
});
