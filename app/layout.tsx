import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "SmartMess • Smart & Transparent Campus Mess",
  description:
    "Rotating QR meal passes, flexible plans & wallet, crowd insights, complaints with escalation, inventory and a transparent mess ledger.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
