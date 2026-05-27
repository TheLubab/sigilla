import Image from "next/image";
import Link from "next/link";
import React from "react";
import gradient from "@/assets/images/gradient1.png";
type Variant = "sidebar" | "navbar" | "primary" | "secondary" | "ghost";
type Size = "icon" | "navbar" | "sm" | "md" | "lg";
const variants: Record<Variant, string> = {
	navbar: "text-base-900 hover:hue-rotate-15 rounded-full transition-all duration-300",
	sidebar: "bg-transparent hover:bg-base-100 rounded-full transition-all duration-300",
	primary: "bg-primary-500 text-base-950 hover:opacity-90 rounded-full transition-all duration-300",
	secondary: "",
	ghost: "",
};
const sizes: Record<Size, string> = {
	navbar: "font-semibold h-9 px-6 text-sm gap-1.5",
	icon: "font-semibold h-10 w-10 text-sm",
	sm: "h-8 px-3 text-sm gap-1.5",
	md: "font-semibold h-10 px-6 text-sm gap-2",
	lg: "h-12 px-6 text-base-50 gap-2.5",
};
export interface ButtonProps
	extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: Variant;
	size?: Size;
	icon?: React.ReactNode;
	iconPosition?: "left" | "right";
	href?: string;
}
export function Button({
	variant = "primary",
	size = "md",
	icon,
	iconPosition = "left",
	children,
	className = "",
	disabled = false,
	href,
	...props
}: ButtonProps) {
	const classes = [
		"relative cursor-pointer flex justify-center items-center gap-2",
		sizes[size],
		variants[variant],
		className,
	]
		.filter(Boolean)
		.join(" ");

	const content = (
		<>
			{(icon && iconPosition === "left") && icon}
			{children && <span className="relative z-20">{children}</span>}
			{(icon && iconPosition === "right") && icon}
			{variant === "navbar"
				&&
				<Image
					alt="background abstract"
					src={gradient}
					placeholder="blur"
					quality={100}
					fill
					sizes="100px"
					className="z-10 object-cover rounded-full absolute inset-0"
				/>
			}
		</>
	);

	if (href && !disabled) {
		return (
			<Link
				href={href}
				className={classes}
				{...(props as unknown as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
			>
				{content}
			</Link>
		);
	}

	return (
		<button className={classes} disabled={disabled} {...props}>
			{content}
		</button>
	);
}
