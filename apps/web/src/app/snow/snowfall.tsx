const layers = ["far", "middle", "near"];

export const Snowfall = ({ position = "fixed" }: { position?: "fixed" | "absolute" }) => (
  <div
    aria-hidden
    className={`pointer-events-none inset-0 -z-10 overflow-hidden motion-reduce:hidden ${position}`}
  >
    {layers.map((layer) => (
      <span key={layer} className={`snow-layer snow-${layer}`} />
    ))}
  </div>
);
