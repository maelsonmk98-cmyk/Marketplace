export default function manifest() {
  return {
    name: "Alcance | Marketplace Local",
    short_name: "Alcance",
    description: "Comércio local de Barra da Estiva, Bahia.",
    start_url: "/",
    scope: "/",
    lang: "pt-BR",
    display: "standalone",
    background_color: "#F4F6F8",
    theme_color: "#082442",
    icons: [192, 512].map((size) => ({
      src: `/alcance-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
      purpose: "any maskable",
    })),
  };
}
