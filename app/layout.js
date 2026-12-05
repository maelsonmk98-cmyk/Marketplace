import "./globals.css";
import { siteOrigin } from "../lib/site";
import PasswordRecovery from "../components/PasswordRecovery";

export const metadata = {
  metadataBase: new URL(siteOrigin),
  icons: { icon: "/alcance-192.png" },
  title: "Alcance | Marketplace Local",
  description:
    "Compre no comércio de Barra da Estiva e receba no mesmo dia.",
  applicationName: "Alcance",
};

export const viewport = { themeColor: "#082442" };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}<PasswordRecovery /></body>
    </html>
  );
}
