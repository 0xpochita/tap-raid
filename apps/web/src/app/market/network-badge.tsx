export function NetworkBadge() {
  return (
    <p className="flex h-8 shrink-0 items-center overflow-hidden rounded-lg border border-line bg-panel pr-2 text-[11px] sm:pr-2.5 sm:text-xs whitespace-nowrap text-muted">
      <span aria-hidden className="mr-1.5 h-full w-2 sm:mr-2 bg-[url(/candy-stripe.svg)]" />
      <span className="font-semibold text-ink">Devnet</span>
      <span className="ml-1.5 max-sm:hidden">Test money</span>
    </p>
  );
}
