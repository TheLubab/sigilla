import type { ReactNode } from "react";

const variants = {
	blue: { from: "rgb(103 232 249)", to: "rgb(37 99 235)", stroke: "rgb(165 243 252)" },
	red: { from: "rgb(252 165 165)", to: "rgb(220 38 38)", stroke: "rgb(254 202 202)" },
	gray: { from: "rgb(209 213 219)", to: "rgb(75 85 99)", stroke: "rgb(229 231 235)" },
};

type Props = {
	variant?: keyof typeof variants;
	className?: string;
	children?: ReactNode;
};

export default function Shield({ variant = "blue", className = "w-20", children }: Props) {
	const c = variants[variant];
	const id = `shield-${variant}`;

	return (
		<div className={`relative inline-block ${className}`}>
			<svg viewBox="0 0 600 667" fill="none" className="w-full h-full">
				<defs>
					<linearGradient id={id} x1="300" y1="33" x2="300" y2="633" gradientUnits="userSpaceOnUse">
						<stop stopColor={c.from} />
						<stop offset="1" stopColor={c.to} />
					</linearGradient>
				</defs>
				<path
					d="M566.667 133.333C566.667 133.333 539.477 133.333 533.337 133.333C442.27 133.333 362.903 97.8283 299.997 33.3333C237.093 97.826 157.733 133.333 66.6697 133.333C60.5297 133.333 33.3364 133.333 33.3364 133.333C33.3364 133.333 33.3334 200 33.3334 238.87C33.3334 428.653 146.647 588.12 300 633.333C453.353 588.12 566.667 428.653 566.667 238.87C566.667 200 566.667 133.333 566.667 133.333Z"
					fill={`url(#${id})`}
					stroke={c.stroke}
					strokeOpacity="0.49"
					strokeWidth="66.6667"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
			{children && (
				<div className="absolute inset-0 grid place-items-center">
					{children}
				</div>
			)}
		</div>
	);
}
