import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerClose,
} from "@/components/ui/drawer";
import { X } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  snapPoints?: (number | string)[];
}

export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  snapPoints,
}: Props) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} snapPoints={snapPoints}>
      <DrawerContent className="max-h-[85dvh] rounded-t-3xl">
        <div className="mx-auto mt-3 mb-1 h-1.5 w-12 rounded-full bg-muted-foreground/30" />
        <DrawerHeader className="px-5 pb-2 pt-1 flex items-start justify-between">
          <div>
            <DrawerTitle className="text-base font-bold text-foreground">{title}</DrawerTitle>
            {description ? (
              <DrawerDescription className="text-xs text-muted-foreground mt-0.5">{description}</DrawerDescription>
            ) : (
              <DrawerDescription className="sr-only">{title}</DrawerDescription>
            )}
          </div>
          <DrawerClose className="rounded-full p-1.5 hover:bg-muted transition-colors -mt-0.5">
            <X className="w-4 h-4 text-muted-foreground" />
          </DrawerClose>
        </DrawerHeader>
        <div className="px-5 pb-8 overflow-y-auto">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}
