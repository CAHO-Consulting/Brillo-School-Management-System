import { Link } from "wouter";
import { FileText, ChevronRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { card } from "../constants";
import { SectionLabel } from "./SectionLabel";

export function DocumentsLinkCard({ childFirstName }: { childFirstName: string }) {
  const { t } = useI18n();

  return (
    <div className="space-y-3">
      <SectionLabel>{t("docs.title")}</SectionLabel>
      <Link href="/documents">
        <button className={`${card} w-full flex items-center justify-between hover:bg-muted/60 active:bg-muted transition-colors`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <span className="text-sm font-semibold text-foreground">
              {t("docs.childs_documents", { name: childFirstName })}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
        </button>
      </Link>
    </div>
  );
}
