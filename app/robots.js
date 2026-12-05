import { siteOrigin } from "../lib/site";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/vendedor/", "/conta", "/checkout", "/pedidos", "/enderecos", "/favoritos"],
    },
    sitemap: `${siteOrigin}/sitemap.xml`,
  };
}
