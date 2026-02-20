import type { Metadata } from "next";
import { Inter, Noto_Kufi_Arabic } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { LocaleProvider } from "@/hooks/use-locale";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-latin",
});

const notoKufiArabic = Noto_Kufi_Arabic({
  subsets: ["arabic"],
  variable: "--font-arabic",
});

export const metadata: Metadata = {
  title: "RoadWatch Dashboard | لوحة مخالفات الطرق",
  description: "Bilingual road violations monitoring dashboard / لوحة ثنائية اللغة لمراقبة مخالفات الطرق",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${inter.variable} ${notoKufiArabic.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={true}
          disableTransitionOnChange
        >
          <LocaleProvider>{children}</LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
