type AnyFn = (...args: never[]) => unknown;
type BoundOptions<O> = Omit<O, "package">;

type Bound<F> = F extends (options: infer O) => infer R
	? object extends BoundOptions<O>
		? (options?: BoundOptions<O>) => R
		: (options: BoundOptions<O>) => R
	: F;

export type WithBoundPackage<M> = {
	[K in keyof M]: M[K] extends AnyFn ? Bound<M[K]> : M[K];
};

/**
 * Wraps a codegen-emitted module so every exported function has its
 * `package` option pre-bound. Non-function exports (BCS structs) pass through
 * unchanged. The returned object is shape-compatible with the original module
 * minus the `package?` field.
 */
export function bindPackage<M extends Record<string, unknown>>(
	module: M,
	pkg: string,
): WithBoundPackage<M> {
	const out: Record<string, unknown> = {};
	for (const [k, v] of Object.entries(module)) {
		if (typeof v === "function") {
			const fn = v as (opts: Record<string, unknown>) => unknown;
			out[k] = (options: Record<string, unknown> = {}) =>
				fn({ ...options, package: pkg });
		} else {
			out[k] = v;
		}
	}
	return out as WithBoundPackage<M>;
}
