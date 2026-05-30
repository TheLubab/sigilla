export interface Coin {
	address: string;
	type: string;
	decimals: number;

	name: string;
	symbol: string;
	description: string;
	iconUrl: string;

	/** On-chain `CoinMetadata` object id (same as the deprecated `currencyId`). */
	metadataId?: string;

	/** Pyth price-feed id (hex). */
	feed?: string;
	/** Pyth `PriceInfoObject` shared-object id, for on-chain oracle reads. */
	priceInfoObjectId?: string;
}

export interface MarginPool {
	address: string;
	type: string;
}
