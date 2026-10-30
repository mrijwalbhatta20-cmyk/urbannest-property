export const MARKETS = {
  US: {
    name: "United States",
    currency: "USD",
    locale: "en-US",
  },
  GB: {
    name: "United Kingdom",
    currency: "GBP",
    locale: "en-GB",
  },
  CA: {
    name: "Canada",
    currency: "CAD",
    locale: "en-CA",
  },
  AE: {
    name: "Dubai / UAE",
    currency: "AED",
    locale: "en-AE",
  },
} as const;

export type MarketCode = keyof typeof MARKETS;

export function isMarketCode(value: string): value is MarketCode {
  return Object.prototype.hasOwnProperty.call(MARKETS, value);
}