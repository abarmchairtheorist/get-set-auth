import type { Metadata } from "next";
import { Radio_Canada_Big, Spline_Sans_Mono, Wix_Madefor_Display } from "next/font/google";
import { TopNav } from "@/components/layout/top-nav";
import "./globals.css";

// Downloaded when the site is built and served from it. Browsers never contact Google.
const heading = Wix_Madefor_Display({ variable: "--font-heading", subsets: ["latin"] });
const body = Radio_Canada_Big({ variable: "--font-body", subsets: ["latin"] });
const code = Spline_Sans_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Get Set Auth", template: "%s | Get Set Auth" },
  description:
    "OAuth setup, requirements and approval guidance for developers.",
};

// Runs before the first paint. Follows the device until someone uses the switch.
const themeScript = `(()=>{const d=matchMedia("(prefers-color-scheme: dark)");const set=()=>{let s=null;try{s=localStorage.getItem("theme")}catch{}
const r=document.documentElement;if(s!=="dark"&&s!=="light"){if(r.dataset.chosen)return;s=d.matches?"dark":"light"}r.dataset.theme=s};set();d.addEventListener("change",set);addEventListener("storage",set)})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${heading.variable} ${body.variable} ${code.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans text-base">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-raised focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <TopNav />
        {children}
      </body>
    </html>
  );
}
