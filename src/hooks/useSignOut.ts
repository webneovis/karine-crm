import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

/** Signs the current user out, shows confirmation, and redirects to `/auth`. */
export function useSignOut() {
  const navigate = useNavigate();

  return async () => {
    await supabase.auth.signOut();
    toast.success("Вы вышли из системы");
    navigate({ to: "/auth", replace: true });
  };
}
