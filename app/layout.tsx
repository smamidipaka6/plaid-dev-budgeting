import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Budget",
  description: "Personal finance dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${outfit.className} h-full`}>
      <body className="h-full bg-[#080808] text-[#f0f0f0]">
        <div className="flex h-full">
          <Sidebar />
          <main className="flex-1 overflow-auto pb-16 md:pb-0 min-w-0">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
