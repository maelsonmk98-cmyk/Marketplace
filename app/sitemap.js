import { siteOrigin } from "../lib/site";

export default function sitemap() {
  return ["/", "/catalogo", "/quero-vender", "/atendimento"].map((path) => ({
    url: new URL(path, siteOrigin).href,
  }));
}
