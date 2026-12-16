import Script from "next/script";
import "@fontsource/cookie/latin-400";
import "@fontsource/raleway/latin-500";
import "@fontsource/raleway/latin-700";
import "@fontsource/raleway/latin-800";
import "./globals.css";
import { SideEffects } from "./sideeffect";

import { data } from "@/src/data";

export const metadata = {
  title: `${data.profile.name} | ${data.profile.role}`,
  description: data.profile.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark">
      <body>
        <SideEffects />
        {children}
        <Script
          defer
          src="https://cloud.umami.is/script.js"
          data-website-id="0d3d4c30-7ba8-4154-aaab-c44303313ffa"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
