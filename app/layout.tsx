import "@fontsource/cookie/latin-400";
import "@fontsource/raleway/latin-500";
import "@fontsource/raleway/latin-700";
import "@fontsource/raleway/latin-800";
import "./globals.css";
import { SideEffects } from "./sideeffect";

export const metadata = {
  title: "Utkarsh Kumar | DevOps & Full-stack Engineer",
  description:
    "Explore Utkarsh Kumar’s experience, projects and tools on a dive from the ocean surface to 1,000 metres.",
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
      </body>
    </html>
  );
}
