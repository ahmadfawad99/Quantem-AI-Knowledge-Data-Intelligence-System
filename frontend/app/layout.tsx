import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Quantem Client Portal",
    description: "Secure project and financial tracking for Quantem clients",
};

import LayoutWrapper from "../components/LayoutWrapper";

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className="bg-slate-50 text-slate-900 min-h-screen">
                <LayoutWrapper>
                    {children}
                </LayoutWrapper>
            </body>
        </html>
    );
}
