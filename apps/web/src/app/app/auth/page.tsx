"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import logo from "@/assets/images/logo.png";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr";

// Wallet code can't run during SSR, so lazy-load like the navbar does.
const AuthButton = dynamic(
	() => import("@/components/AuthButton").then((mod) => mod.AuthButton),
	{
		ssr: false,
		loading: () => (
			<div className="h-9 w-44 animate-pulse rounded-full bg-base-200" />
		),
	},
);

export default function Page() {
	return (
		<div className="flex flex-1 items-center justify-center px-6 py-16">
			<div className="w-full max-w-sm rounded-3xl border border-base-200 bg-base-50 p-8 text-center">
				<div className="mx-auto mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-base-900">
					<Image
						alt="Sigilla"
						src={logo}
						placeholder="blur"
						sizes="48px"
						className="h-6 w-6 object-contain"
					/>
				</div>

				<h1 className="text-xl font-bold tracking-tight text-base-900">
					Welcome to Sigilla
				</h1>
				<p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-base-500">
					Connect your Sui wallet and sign in to compose agents and manage your
					agencies.
				</p>

				<div className="mt-8 flex justify-center">
					<AuthButton />
				</div>

				<div className="mt-8 flex items-center justify-center gap-1.5 border-t border-base-200 pt-5 text-xs text-base-400">
					<ShieldCheckIcon className="size-3.5" weight="bold" />
					Non-custodial. We never hold your keys.
				</div>
			</div>
		</div>
	);
}
