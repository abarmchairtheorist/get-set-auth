import type { MetadataRoute } from "next";

/** Looking up a name can cost money, so ask search engines to stay out of it. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/search", "/runs/"] } };
}
