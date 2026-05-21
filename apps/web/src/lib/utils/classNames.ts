export type ClassDictionary = Record<string, any>;
export type ClassArray = ClassValue[];
export type ClassValue = string | number | boolean | undefined | null | ClassDictionary | ClassArray;

const hasOwn = {}.hasOwnProperty;

/**
 * A utility for conditionally joining class names together.
 * 
 * @param args - Strings, objects, arrays, or falsy values to parse.
 * @returns A space-separated string of valid class names.
 * 
 * @example
 * // 1. Simple strings
 * classNames('foo', 'bar'); // => 'foo bar'
 * 
 * @example
 * // 2. Conditional classes via Objects
 * classNames({ 'btn-active': true, 'btn-disabled': false }); // => 'btn-active'
 * 
 * @example
 * // 3. Mixed arguments (Strings, Objects, Falsy values)
 * const isHovered = true;
 * classNames('btn', { 'btn-hover': isHovered }, null, undefined, false); // => 'btn btn-hover'
 * 
 * @example
 * // 4. Arrays & Nested Arrays
 * classNames(['danger', 'large'], 'text-shadow'); // => 'danger large text-shadow'
 */
export default function classNames(...args: ClassValue[]): string {
	let classes = '';

	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		if (arg) {
			classes = appendClass(classes, parseValue(arg));
		}
	}

	return classes;
}

function parseValue(arg: ClassValue): string {
	if (typeof arg === 'string') {
		return arg;
	}

	if (typeof arg !== 'object' || arg === null) {
		return '';
	}

	if (Array.isArray(arg)) {
		return classNames(...arg);
	}

	if (
		arg.toString !== Object.prototype.toString &&
		!arg.toString.toString().includes('[native code]')
	) {
		return arg.toString();
	}

	let classes = '';

	for (const key in arg) {
		if (hasOwn.call(arg, key) && (arg as ClassDictionary)[key]) {
			classes = appendClass(classes, key);
		}
	}

	return classes;
}

function appendClass(value: string, newClass: string): string {
	if (!newClass) {
		return value;
	}

	return value ? `${value} ${newClass}` : newClass;
}
