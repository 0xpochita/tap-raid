export const HOME_DOC = "index";

export const docMenu = [
  {
    title: "Start Here",
    pages: [
      { slug: HOME_DOC, title: "What is Tap Raid?" },
      { slug: "get-ready", title: "Get ready to play" },
      { slug: "networks", title: "Mainnet and the demo" },
      { slug: "first-raid", title: "Your first raid" },
      { slug: "coming-from-a-launchpad", title: "Coming from a launchpad" },
    ],
  },
  {
    title: "The Raid Model",
    pages: [
      { slug: "board", title: "Reading the board" },
      { slug: "multiples", title: "What 5.2x means" },
      { slug: "price-rows", title: "Price rows and ice armour" },
      { slug: "launch-fee", title: "The melting launch fee" },
      { slug: "boss-health", title: "Boss health" },
    ],
  },
  {
    title: "Playing a Raid",
    pages: [
      { slug: "strike", title: "Strike: buy now" },
      { slug: "traps", title: "Traps: buy later" },
      { slug: "amounts", title: "Amount per tap" },
      { slug: "selling", title: "Selling" },
      { slug: "auto-sell", title: "Auto sell" },
    ],
  },
  {
    title: "After the Boss Falls",
    pages: [
      { slug: "boss-falls", title: "When the boss falls" },
      { slug: "results", title: "Results and replay" },
    ],
  },
  {
    title: "Launching a Coin",
    pages: [
      { slug: "launch", title: "Launch a coin" },
      { slug: "opening-buy", title: "The opening buy" },
    ],
  },
  {
    title: "Raiders",
    pages: [
      { slug: "ranking", title: "Ranking and titles" },
      { slug: "profiles", title: "Profiles and following" },
    ],
  },
  {
    title: "Wallets",
    pages: [{ slug: "wallets", title: "Quick play or your wallet" }],
  },
  {
    title: "Built on Meteora",
    pages: [
      { slug: "meteora", title: "What Meteora does here" },
      { slug: "damm-v2", title: "The move to DAMM v2" },
      { slug: "fees", title: "Where the fees go" },
      { slug: "signing", title: "How a tap reaches Solana" },
    ],
  },
  {
    title: "Recipes",
    pages: [
      { slug: "buy-the-dip", title: "Catch a dip with a trap" },
      { slug: "wait-out-the-fee", title: "Wait out the fee" },
      { slug: "take-profit", title: "Take profit on the way up" },
    ],
  },
  {
    title: "Reference",
    pages: [
      { slug: "raid-settings", title: "Raid settings" },
      { slug: "messages", title: "Messages on the board" },
      { slug: "glossary", title: "Glossary" },
    ],
  },
  {
    title: "Safety & Privacy",
    pages: [{ slug: "safety", title: "Safety and privacy" }],
  },
  {
    title: "Troubleshooting & FAQ",
    pages: [
      { slug: "troubleshooting", title: "Troubleshooting" },
      { slug: "faq", title: "Questions and answers" },
    ],
  },
];

export const docPages = docMenu.flatMap(({ title: section, pages }) =>
  pages.map((page) => ({ ...page, section })),
);

export const docPath = (slug: string) => (slug === HOME_DOC ? "/docs" : `/docs/${slug}`);

export function placeOf(slug: string) {
  const index = docPages.findIndex((page) => page.slug === slug);
  if (index < 0) return null;
  return {
    section: docPages[index].section,
    previous: index > 0 ? docPages[index - 1] : null,
    next: docPages.at(index + 1) ?? null,
  };
}
