export type LaunchDraft = { name: string; symbol: string };

export const NAME_LENGTH = 24;
export const SYMBOL_LENGTH = 8;

export const cleanSymbol = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, SYMBOL_LENGTH);

export function findLaunchProblem({ name, symbol }: LaunchDraft, taken: string[]) {
  const length = name.trim().length;
  if (length < 2 || length > NAME_LENGTH) {
    return `Use 2 to ${NAME_LENGTH} characters for the name.`;
  }
  if (symbol.length < 2 || cleanSymbol(symbol) !== symbol) {
    return `Use 2 to ${SYMBOL_LENGTH} letters or numbers for the ticker.`;
  }
  if (taken.includes(symbol)) return `$${symbol} is already on the list. Pick another ticker.`;
  return null;
}
