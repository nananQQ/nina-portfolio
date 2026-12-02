import chinese from "./portfolio.json" with { type: "json" };
import english from "./portfolio.en.json" with { type: "json" };
import { normalizePortfolio } from "./schema.js";

const portfolios = {
  zh: normalizePortfolio(chinese),
  en: normalizePortfolio(english),
};

export let language = "zh";
export let { profile, categories } = portfolios.zh;

export function setLanguage(next) {
  language = next === "en" ? "en" : "zh";
  ({ profile, categories } = portfolios[language]);
}

export function text(zh, en) {
  return language === "en" ? en : zh;
}

export const themes = {
  forest: {
    english: "FOREST ISLAND",
    caption: "把好奇心，走成一座岛。",
    captionEn: "Follow your curiosity around the island.",
    accent: "#3f7761",
    water: "#54bdc5",
    background: "#d5eef0",
  },
  desert: {
    english: "DESERT OASIS",
    caption: "在每一粒沙里，发现新的可能。",
    captionEn: "Explore a quiet island of sand and stone.",
    accent: "#aa6d3e",
    water: "#9bcfd0",
    background: "#f3e1cc",
  },
  ocean: {
    english: "OCEAN GARDEN",
    caption: "潜入灵感，听见自己的回声。",
    captionEn: "Discover the island beneath the waves.",
    accent: "#527ea4",
    water: "#5a9fc5",
    background: "#dce7f6",
  },
};
