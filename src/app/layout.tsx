import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: 'MIRROR "12 AS 1" LIVE 2026 · Ticket Board',
  description:
    'Community ticket availability calendar and exchange board for MIRROR "12 AS 1" LIVE 2026 at AsiaWorld-Arena.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#050814] text-slate-100 selection:bg-cyan-400/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
