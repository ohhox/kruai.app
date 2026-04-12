import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  variable: "--font-noto-sans-thai",
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "KruAI - สร้างสื่อการสอนด้วย AI",
  description:
    "SaaS สำหรับครูไทย ช่วยสร้างสื่อการสอนและแผนการสอนอัตโนมัติด้วย AI ภายใน 3-5 นาที",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${notoSansThai.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-[family-name:var(--font-noto-sans-thai)]">
        {children}
      </body>
    </html>
  );
}
