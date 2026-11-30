export type LinenKind = "ticking" | "gingham" | "floral" | "torchon";

/** which cloth a branch gets: main is always blue ticking */
export function linenFor(branch: string): LinenKind {
  if (branch === "main") return "ticking";
  if (/brown|butter|caramel|choc/i.test(branch)) return "gingham";
  if (/egg|vegan|dairy|free|lemon|yuzu/i.test(branch)) return "floral";
  const kinds: LinenKind[] = ["gingham", "floral", "torchon"];
  let h = 0;
  for (const ch of branch) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return kinds[h % kinds.length];
}

const FLORAL =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><g transform='translate(16 16)'><circle r='4' fill='%23d9a93b'/><g fill='%23f1cf6a'><ellipse cx='0' cy='-8' rx='3.6' ry='5'/><ellipse cx='0' cy='8' rx='3.6' ry='5'/><ellipse cx='-8' cy='0' rx='5' ry='3.6'/><ellipse cx='8' cy='0' rx='5' ry='3.6'/></g><circle r='2.4' fill='%23b07a1e'/></g><g transform='translate(48 48) scale(.7)'><g fill='%23f1cf6a'><ellipse cx='0' cy='-8' rx='3.6' ry='5'/><ellipse cx='0' cy='8' rx='3.6' ry='5'/><ellipse cx='-8' cy='0' rx='5' ry='3.6'/><ellipse cx='8' cy='0' rx='5' ry='3.6'/></g><circle r='3' fill='%23b07a1e'/></g><circle cx='48' cy='14' r='1.6' fill='%23d9a93b'/><circle cx='14' cy='48' r='1.6' fill='%23d9a93b'/></svg>\")";

export const LINEN_STYLE: Record<LinenKind, React.CSSProperties> = {
  ticking: {
    backgroundColor: "#f5f1e8",
    backgroundImage:
      "repeating-linear-gradient(90deg, #3b5c9a 0 6px, transparent 6px 18px, #3b5c9a 18px 19px, transparent 19px 34px)",
  },
  gingham: {
    backgroundColor: "#f6efe4",
    backgroundImage:
      "linear-gradient(90deg, rgba(142,41,39,0.55) 50%, transparent 50%), linear-gradient(rgba(142,41,39,0.55) 50%, transparent 50%)",
    backgroundSize: "20px 20px",
  },
  floral: { backgroundColor: "#f7efda", backgroundImage: FLORAL, backgroundSize: "64px 64px" },
  torchon: {
    backgroundColor: "#f2ece0",
    backgroundImage:
      "linear-gradient(90deg, transparent 10%, #8e2927 10% 12%, transparent 12% 14%, #8e2927 14% 15%, transparent 15% 85%, #8e2927 85% 86%, transparent 86% 88%, #8e2927 88% 90%, transparent 90%), repeating-linear-gradient(0deg, rgba(120,100,80,0.05) 0 2px, transparent 2px 4px)",
  },
};

export const LINEN_NAME: Record<LinenKind, string> = {
  ticking: "blue ticking",
  gingham: "red gingham",
  floral: "yellow floral",
  torchon: "bistro torchon",
};

/** a square of cloth with a soft fold shadow and hemmed edge */
export function Linen({ kind, className = "", style }: { kind: LinenKind; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`shadow-object ${className || "relative"}`} style={{ ...LINEN_STYLE[kind], ...style }}>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(115deg, transparent 46%, rgba(60,40,20,0.07) 50%, transparent 54%), linear-gradient(25deg, transparent 60%, rgba(255,255,255,0.25) 64%, transparent 70%)",
          boxShadow: "inset 0 0 0 4px rgba(255,255,255,0.35)",
        }}
      />
    </div>
  );
}
