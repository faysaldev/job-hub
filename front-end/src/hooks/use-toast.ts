import { toast as show } from "sonner";

interface Message { title: string; description?: string; variant?: "default" | "destructive" }

/** For older pages. Messages go to the one toaster in the root layout. */
export const toast = ({ title, description, variant }: Message) => {
  (variant === "destructive" ? show.error : show.success)(title, { description });
};
export const useToast = () => ({ toast });
