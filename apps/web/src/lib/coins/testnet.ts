import type { Coin, MarginPool } from "./types";

export const TESTNET_COINS = {
	DEEP: {
		address: "0x36dbef866a1d62bf7328989a10fb2f07d769f4ee587c0de4a0a256e57e0a58a8",
		type: "0x36dbef866a1d62bf7328989a10fb2f07d769f4ee587c0de4a0a256e57e0a58a8::deep::DEEP",
		decimals: 6,
		name: "DeepBook Token",
		symbol: "DEEP",
		description:
			"The DEEP token secures the DeepBook protocol, the premier wholesale liquidity venue for on-chain trading.",
		iconUrl: "https://images.deepbook.tech/icon.svg",
		metadataId: "0xbf1b77e244f649c736a44898585cc8ac939fbb0bbdf1d8d2a183978cc312e613",
		feed: "0x99137a18354efa7fb6840889d059fdb04c46a6ce21be97ab60d9ad93e91ac758",
		priceInfoObjectId: "0x3d52fffa2cd9e54b39bb36d282bdda560b15b8b4fdf4766a3c58499ef172bafc",
	},
	SUI: {
		address: "0x0000000000000000000000000000000000000000000000000000000000000002",
		type: "0x0000000000000000000000000000000000000000000000000000000000000002::sui::SUI",
		decimals: 9,
		name: "Sui",
		symbol: "SUI",
		description: "",
		iconUrl: "",
		metadataId: "0xf256d3fb6a50eaa748d94335b34f2982fbc3b63ceec78cafaa29ebc9ebaf2bbc",
		feed: "0x50c67b3fd225db8912a424dd4baed60ffdde625ed2feaaf283724f9608fea266",
		priceInfoObjectId: "0x1ebb295c789cc42b3b2a1606482cd1c7124076a0f5676718501fda8c7fd075a0",
	},
	DBUSDC: {
		address: "0xf7152c05930480cd740d7311b5b8b45c6f488e3a53a11c3f74a6fac36a52e0d7",
		type: "0xf7152c05930480cd740d7311b5b8b45c6f488e3a53a11c3f74a6fac36a52e0d7::DBUSDC::DBUSDC",
		decimals: 6,
		name: "",
		symbol: "DBUSDC",
		description: "",
		iconUrl: "",
		metadataId: "0x509db0f9283c9ee4fdc5b99028a439d3639f49e9709e3d7a6de14b3bfdb0c784",
		feed: "0x41f3625971ca2ed2263e78573fe5ce23e13d2558ed3f2e47ab0f84fb9e7ae722",
		priceInfoObjectId: "0x9c4dd4008297ffa5e480684b8100ec21cc934405ed9a25d4e4d7b6259aad9c81",
	},
	DBTC: {
		address: "0x6502dae813dbe5e42643c119a6450a518481f03063febc7e20238e43b6ea9e86",
		type: "0x6502dae813dbe5e42643c119a6450a518481f03063febc7e20238e43b6ea9e86::dbtc::DBTC",
		decimals: 8,
		name: "DeepBook BTC",
		symbol: "DBTC",
		description: "DeepBook Test BTC",
		iconUrl: "https://upload.wikimedia.org/wikipedia/commons/4/46/Bitcoin.svg",
		metadataId: "0x3ef2afa2126704bf721b9c8495d94288f6bd090fc454fe3e1613eb765a8a348f",
		feed: "0xf9c0172ba10dfa4d19088d94f5bf61d3b54d5bd7483a322a982e1373ee8ea31b",
		priceInfoObjectId: "0x72431a238277695d3f31e4425225a4462674ee6cceeea9d66447b210755fffba",
	},
	DBUSDT: {
		address: "0xf7152c05930480cd740d7311b5b8b45c6f488e3a53a11c3f74a6fac36a52e0d7",
		type: "0xf7152c05930480cd740d7311b5b8b45c6f488e3a53a11c3f74a6fac36a52e0d7::DBUSDT::DBUSDT",
		decimals: 6,
		name: "",
		symbol: "DBUSDT",
		description: "",
		iconUrl: "",
	},
	WAL: {
		address: "0x9ef7676a9f81937a52ae4b2af8d511a28a0b080477c0c2db40b0ab8882240d76",
		type: "0x9ef7676a9f81937a52ae4b2af8d511a28a0b080477c0c2db40b0ab8882240d76::wal::WAL",
		decimals: 9,
		name: "",
		symbol: "WAL",
		description: "",
		iconUrl: "",
	},
} as const satisfies Record<string, Coin>;

export const TESTNET_MARGIN_POOLS = {
	SUI: {
		address: "0xcdbbe6a72e639b647296788e2e4b1cac5cea4246028ba388ba1332ff9a382eea",
		type: TESTNET_COINS.SUI.type,
	},
	DBUSDC: {
		address: "0xf08568da93834e1ee04f09902ac7b1e78d3fdf113ab4d2106c7265e95318b14d",
		type: TESTNET_COINS.DBUSDC.type,
	},
	DEEP: {
		address: "0x610640613f21d9e688d6f8103d17df22315c32e0c80590ce64951a1991378b55",
		type: TESTNET_COINS.DEEP.type,
	},
	DBTC: {
		address: "0xf3440b4aafcc8b12fc4b242e9590c52873b8238a0d0e52fbf9dae61d2970796a",
		type: TESTNET_COINS.DBTC.type,
	},
} as const satisfies Record<string, MarginPool>;
