type IconProps = { className: string };

const shapes = {
  chevron: "m6 9 6 6 6-6",
  search: "M17.5 11a6.5 6.5 0 1 1-13 0 6.500 6.500 0 0 1 13 0ZM16 16l4.500 4.500",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  page: "M6 3h8l4 4v14H6zM9 12h6M9 16h6",
};

const iconOf = (shape: keyof typeof shapes) =>
  function Icon({ className }: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className={`shrink-0 ${className}`}
      >
        <path d={shapes[shape]} />
      </svg>
    );
  };

export const Chevron = iconOf("chevron");
export const SearchMark = iconOf("search");
export const CopyMark = iconOf("copy");
export const PageMark = iconOf("page");
