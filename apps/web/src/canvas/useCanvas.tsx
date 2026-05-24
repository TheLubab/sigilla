"use client";
import { createContext, useContext, useRef } from "react";
import { useStore } from "zustand";
import { createCanvasStore, type CanvasState, type CanvasInit } from "./store";

type Store = ReturnType<typeof createCanvasStore>;
const CanvasContext = createContext<Store | null>(null);

export function CanvasProvider({
	init,
	children,
}: {
	init: CanvasInit;
	children: React.ReactNode;
}) {
	const storeRef = useRef<Store>(createCanvasStore(init));
	if (!storeRef.current) storeRef.current = createCanvasStore(init);

	return (
		<CanvasContext.Provider value={storeRef.current}>
			{children}
		</CanvasContext.Provider>
	);
}

export function useCanvas<T>(selector: (s: CanvasState) => T): T {
	const store = useContext(CanvasContext);
	if (!store) throw new Error("useCanvas must be used within CanvasProvider");
	return useStore(store, selector);
}
