import type { Metadata } from "next";
import { ReactNode } from "react";
import { Geist, Geist_Mono, JetBrains_Mono } from "next/font/google";
import { Toaster } from 'react-hot-toast';
import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({
	subsets: ["latin"],
	variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({subsets:['latin'],variable:'--font-mono'});

export const metadata: Metadata = {
	title: "Sigilla",
	description: "Orchestration for on-chain AI agents on Sui.",
};


export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en" className={cn(geist.variable, "font-mono", jetbrainsMono.variable)}>
			<body>
				{children}
				<Toaster />
			</body>
		</html>
	);
}
