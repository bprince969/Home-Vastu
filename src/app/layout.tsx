import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope, Tiro_Devanagari_Hindi, Noto_Sans_Devanagari } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { BRAND } from "../../config/brand";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import type { Lang } from "@/lib/i18n/dictionary";
import { Analytics } from "@/components/Analytics";

const display = Cormorant_Garamond({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Manrope({ variable: "--font-body", subsets: ["latin"] });
const displayHi = Tiro_Devanagari_Hindi({ variable: "--font-display-hi", subsets: ["devanagari"], weight: "400" });
const bodyHi = Noto_Sans_Devanagari({ variable: "--font-body-hi", subsets: ["devanagari"] });

export const instant = false; // reads the lang cookie on every request

export const metadata: Metadata = {
  title: `${BRAND.name} — ${BRAND.tagline.en}`,
  description: BRAND.tagline.en,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const lang: Lang = cookieStore.get("lang")?.value === "hi" ? "hi" : "en";

  return (
    <html
      lang={lang}
      className={`${display.variable} ${body.variable} ${displayHi.variable} ${bodyHi.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Analytics />
        <LanguageProvider initialLang={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
