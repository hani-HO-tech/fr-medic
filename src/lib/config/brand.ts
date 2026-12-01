export const brand = {
  name: "FR MEDIC",
  descriptor: "Parapharmacie & Beauty Store",
  defaultLocale: "fr",
  supportedLocales: ["fr", "ar"] as const,
  currency: "DZD",
  directionByLocale: {
    fr: "ltr",
    ar: "rtl",
  } as const,
  colors: {
    white: "#FFFFFF",
    lightSage: "#E8F1EB",
    medicalGreen: "#75A889",
    deepGreen: "#244D3A",
  },
} as const;

export type StoreLocale = (typeof brand.supportedLocales)[number];
