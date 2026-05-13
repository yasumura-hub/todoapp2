import type { Metadata } from "next";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";
const noto = Noto_Sans_JP({ subsets: ["latin"], weight: ["400","500","700"] });
export const metadata: Metadata = { title: "ToDo繧｢繝励Μ", description: "繧ｿ繧ｹ繧ｯ邂｡逅・い繝励Μ" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (<html lang="ja"><body className={`${noto.className} antialiased bg-green-50 min-h-screen`}>{children}</body></html>);
}
