const sizes = {
  card: { place: "-inset-x-1.5 -top-3 h-10", end: 33 },
  button: { place: "inset-x-3 -top-1.5 h-4.5", end: 15 },
  wide: { place: "inset-x-5 -top-2 h-6", end: 20 },
};

export function SnowCap({ size = "card" }: { size?: keyof typeof sizes }) {
  const { place, end } = sizes[size];
  return (
    <span
      aria-hidden
      className={`snow-cap pointer-events-none absolute ${place}`}
      style={{
        borderStyle: "solid",
        borderWidth: `0 ${end}px`,
        borderImage: `url(/snow-cap.webp) 0 80 fill / 0 ${end}px / 0 round`,
      }}
    />
  );
}
