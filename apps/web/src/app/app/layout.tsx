"use client";
import { AppNavbar } from "@/components/AppNavbar";
import dynamic from "next/dynamic";
import { ReactNode } from "react";

const Providers = dynamic(
	() => import('./providers').then((mod) => mod.Providers),
	{ ssr: false },
);

export default function AppLayout({ children }: { children: ReactNode }) {
	return (
		<div className="flex h-screen flex-col bg-bg">
			<Providers>
				<>
					<AppNavbar />
					{children}
				</>
			</Providers>
		</div>
	);
}
