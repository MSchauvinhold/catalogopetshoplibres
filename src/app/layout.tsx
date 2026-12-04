import type { Metadata, Viewport } from "next";
import { Figtree, Montserrat } from "next/font/google";
import { preconnect } from "react-dom";
import "./globals.css";

// Mismas tipografías que el sistema de inventario.
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], display: "swap" });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  // Dominio público del catálogo (para las vistas previas al compartir el link).
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3010"),
  title: { default: "Libres Pet Shop · Catálogo online", template: "%s · Libres Pet Shop" },
  description:
    "Alimentos, accesorios e higiene para tu mascota. Armá tu pedido online y envialo por WhatsApp: retiro en el local o envío a domicilio.",
  openGraph: {
    title: "Libres Pet Shop · Catálogo online",
    description: "Armá tu pedido y envialo por WhatsApp.",
    images: [{ url: "/og-logo.png", width: 512, height: 512, alt: "Libres Pet Shop" }],
    locale: "es_AR",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Libres Pet Shop · Catálogo online",
    description: "Armá tu pedido y envialo por WhatsApp.",
    images: ["/og-logo.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Las fotos de los productos vienen de Cloudinary (las mismas del inventario).
  preconnect("https://res.cloudinary.com");

  return (
    <html lang="es-AR" className={`${montserrat.variable} ${figtree.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
