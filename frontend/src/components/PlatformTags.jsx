import { getPlatform } from "../constants/platforms";

export default function PlatformTags({ platforms, size = "sm", onClick }) {
  if (!platforms?.length) return null;

  const sizeClass =
    size === "xs"
      ? "text-[9px] px-1.5 py-0.5"
      : "text-[10px] px-2 py-0.5";

  return (
    <div className="flex flex-wrap gap-1">
      {platforms.map((id) => {
        const p = getPlatform(id);
        if (!p) return null;
        const Tag = onClick ? "button" : "span";
        return (
          <Tag
            key={id}
            type={onClick ? "button" : undefined}
            onClick={onClick ? () => onClick(id) : undefined}
            className={`${sizeClass} rounded-lg border font-medium transition-all duration-150 ${
              onClick ? "hover:brightness-125 cursor-pointer" : ""
            }`}
            style={{
              borderColor: p.color + "44",
              background: p.color + "15",
              color: p.color,
            }}
            title={`Best for ${p.name}`}
          >
            {p.name}
          </Tag>
        );
      })}
    </div>
  );
}
