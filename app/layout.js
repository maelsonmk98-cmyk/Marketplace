import "./globals.css";
import PasswordRecovery from "../components/PasswordRecovery";

export const metadata = {
  title: "Alcance | Marketplace Local",
  description:
    "Compre no comércio de Barra da Estiva e receba no mesmo dia.",
  applicationName: "Alcance",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}<PasswordRecovery /></body>
    </html>
  );
}
