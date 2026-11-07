import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSignedUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

export function ClientAvatar({
  photo,
  name,
  className,
}: {
  photo: string | null | undefined;
  name: string;
  className?: string;
}) {
  const { data: url } = useSignedUrl(photo);
  return (
    <Avatar className={cn("size-10 border border-border", className)}>
      {url ? <AvatarImage src={url} alt={name} className="object-cover" /> : null}
      <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
        {name.trim().slice(0, 2).toUpperCase() || "К"}
      </AvatarFallback>
    </Avatar>
  );
}
