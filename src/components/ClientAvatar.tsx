import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSignedUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

export function ClientAvatar({
  photo,
  name,
  className,
  inactive = false,
}: {
  photo: string | null | undefined;
  name: string;
  className?: string;
  inactive?: boolean;
}) {
  const { data: url } = useSignedUrl(photo);
  return (
    <Avatar className={cn("size-10 border border-border", className)}>
      {url ? <AvatarImage src={url} alt={name} className={cn("object-cover", inactive && "opacity-50")} /> : null}
      <AvatarFallback className={cn("bg-secondary text-xs font-semibold", inactive ? "text-muted-foreground" : "text-secondary-foreground")}>
        {name.trim().slice(0, 2).toUpperCase() || "К"}
      </AvatarFallback>
    </Avatar>
  );
}
