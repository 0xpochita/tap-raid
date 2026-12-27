import Image from "next/image";

type CoinLogoProps = { picture: string; size: number; hasHat?: boolean };

export function CoinLogo({ picture, size, hasHat = false }: CoinLogoProps) {
  const art = Math.round(size * 0.8);
  return (
    <span
      className="relative grid shrink-0 place-items-center rounded-xl border border-line bg-snow"
      style={{ width: size, height: size }}
    >
      <Image
        src={picture}
        alt=""
        width={art}
        height={art}
        unoptimized
        className="object-contain"
        style={{ width: art, height: art }}
      />
      {hasHat && (
        <Image
          src="/mascots/santa-hat.webp"
          alt=""
          width={Math.round(size * 0.7)}
          height={Math.round(size * 0.7)}
          unoptimized
          className="absolute -top-[36%] -left-[24%] -rotate-12"
        />
      )}
    </span>
  );
}
