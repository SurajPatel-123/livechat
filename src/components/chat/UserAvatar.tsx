import { cn } from "@/lib/utils";

const COLORS = [
  "bg-violet-600", "bg-blue-600", "bg-emerald-600",
  "bg-orange-600", "bg-pink-600", "bg-teal-600", "bg-indigo-600",
];

function getColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
}

interface Props {
  name: string;
  avatarUrl?: string;
  isGroup?: boolean;
  size?: "sm" | "md" | "lg";
}

const sizes = {
  sm: "w-7 h-7 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-14 h-14 text-lg",
};

export function UserAvatar({ name, avatarUrl, isGroup, size = "md" }: Props) {
  if (isGroup) {
    return (
      <div className={cn("rounded-full flex items-center justify-center bg-accent-muted border border-accent-primary text-accent-primary font-bold", sizes[size])}>
        👥
      </div>
    );
  }

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={cn("rounded-full object-cover", sizes[size])}
      />
    );
  }

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className={cn("rounded-full flex items-center justify-center font-semibold text-white", sizes[size], getColor(name))}>
      {initials}
    </div>
  );
}
