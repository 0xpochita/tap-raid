import Image from "next/image";
import Link from "next/link";
import { readInline } from "@/application/docs";
import type { Block } from "@/application/docs";
import { DocClip } from "./doc-clip";
import { DocVideo } from "./doc-video";
import { FeeChart } from "./fee-chart";
import { RowCostChart } from "./row-cost-chart";

const charts: Record<string, () => React.ReactNode> = {
  "chart:fee": FeeChart,
  "chart:rows": RowCostChart,
};

const linkStyle = "font-semibold text-red underline underline-offset-2 hover:text-red-deep";

function Prose({ text }: { text: string }) {
  return readInline(text).map((part, index) => {
    if (part.kind === "strong") {
      return (
        <strong key={index} className="font-semibold text-ink">
          {part.text}
        </strong>
      );
    }
    if (part.kind === "code") {
      return (
        <code key={index} className="rounded-md bg-snow px-1.5 py-0.5 text-[0.9em]">
          {part.text}
        </code>
      );
    }
    if (part.kind === "link") {
      return part.href.startsWith("/") ? (
        <Link key={index} href={part.href} className={linkStyle}>
          {part.text}
        </Link>
      ) : (
        <a key={index} href={part.href} target="_blank" rel="noreferrer" className={linkStyle}>
          {part.text}
        </a>
      );
    }
    return part.text;
  });
}

type Of<Kind extends Block["kind"]> = Extract<Block, { kind: Kind }>;

function Heading({ level, id, text }: Of<"heading">) {
  const Tag = level === 2 ? "h2" : "h3";
  const size = level === 2 ? "mt-10 text-2xl sm:text-3xl" : "mt-7 text-xl";
  return (
    <Tag id={id} className={`scroll-mt-6 font-normal tracking-tight ${size}`}>
      <a href={`#${id}`} className="hover:text-red">
        {text}
      </a>
    </Tag>
  );
}

function List({ isOrdered, items }: Of<"list">) {
  const Tag = isOrdered ? "ol" : "ul";
  return (
    <Tag
      className={`mt-4 flex flex-col gap-2 pl-6 marker:text-red ${isOrdered ? "list-decimal" : "list-disc"}`}
    >
      {items.map((item) => (
        <li key={item} className="pl-1 leading-7 text-pretty">
          <Prose text={item} />
        </li>
      ))}
    </Tag>
  );
}

function Table({ head, rows }: Of<"table">) {
  return (
    <div className="mt-5 overflow-x-auto rounded-xl border border-line">
      <table className="w-full text-left text-sm tabular-nums">
        <thead className="bg-snow">
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col" className="px-4 py-2.5 font-semibold whitespace-nowrap">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((cells) => (
            <tr key={cells[0]}>
              {cells.map((cell, index) => (
                <td key={head[index]} className="px-4 py-2.5 align-top leading-6">
                  <Prose text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Picture({ caption, source, width, height }: Of<"figure">) {
  const Chart = charts[source];
  if (Chart) return <Chart />;
  if (source.startsWith("https://youtu.be/")) {
    return <DocVideo source={source} label={caption} width={width} height={height} />;
  }
  if (source.endsWith(".mp4")) {
    return <DocClip source={source} label={caption} width={width} height={height} />;
  }
  return (
    <Image
      src={source}
      alt={caption}
      width={width}
      height={height}
      unoptimized
      className="mx-auto h-auto max-h-144 w-auto"
    />
  );
}

function Figure(figure: Of<"figure">) {
  return (
    <figure className="mt-6 overflow-hidden rounded-xl border border-line">
      <Picture {...figure} />
      <figcaption className="border-t border-line px-4 py-2.5 text-sm text-pretty text-muted">
        {figure.caption}
      </figcaption>
    </figure>
  );
}

function DocBlock({ block }: { block: Block }) {
  switch (block.kind) {
    case "heading":
      return <Heading {...block} />;
    case "list":
      return <List {...block} />;
    case "table":
      return <Table {...block} />;
    case "figure":
      return <Figure {...block} />;
    case "code":
      return (
        <pre className="mt-5 overflow-x-auto rounded-xl border border-line bg-snow p-4 text-sm leading-6">
          <code>{block.text}</code>
        </pre>
      );
    case "note":
      return (
        <p className="mt-5 rounded-xl border border-line border-l-4 border-l-red px-4 py-3 leading-7 text-pretty">
          <Prose text={block.text} />
        </p>
      );
    case "paragraph":
      return (
        <p className="mt-4 leading-7 text-pretty">
          <Prose text={block.text} />
        </p>
      );
  }
}

export const DocBlocks = ({ blocks }: { blocks: Block[] }) =>
  blocks.map((block, index) => <DocBlock key={index} block={block} />);
