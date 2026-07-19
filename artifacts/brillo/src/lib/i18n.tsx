import { createContext, useContext, useState, type ReactNode, useCallback } from "react";
import en from "@/locales/en.json";
import es from "@/locales/es.json";

export type Lang = "en" | "es";

const DICTS: Record<Lang, Record<string, string>> = { en, es };
const LOCALES: Record<Lang, string> = { en: "en-US", es: "es-MX" };

interface I18nContextType {
  lang: Lang;
  locale: string;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    return (localStorage.getItem("brillo_lang") as Lang) ?? "en";
  });

  const changeLang = (l: Lang) => {
    localStorage.setItem("brillo_lang", l);
    setLang(l);
  };

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      const dict = DICTS[lang];
      let str = dict[key] ?? DICTS["en"][key] ?? key;
      if (vars) {
        Object.entries(vars).forEach(([k, v]) => {
          str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        });
      }
      return str;
    },
    [lang]
  );

  return (
    <I18nContext.Provider value={{ lang, locale: LOCALES[lang], setLang: changeLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within LangProvider");
  return ctx;
}
