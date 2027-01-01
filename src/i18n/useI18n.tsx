// Contexto ligero de internacionalización de la interfaz (ES / EN).
// - Detecta el idioma en el primer arranque con navigator.language.
// - Persiste la preferencia en localStorage bajo `p5xtes_ui_lang`.
// - Expone `t(clave, params)` totalmente tipado a partir del diccionario `es`.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { es, type TranslationKey } from "./es";
import { en } from "./en";

export type { TranslationKey };
export type UiLang = "es" | "en";

const STORAGE_KEY = "p5xtes_ui_lang";

type TranslationParams = Record<string, string | number>;

interface I18nContextValue {
  lang: UiLang;
  setLang: (lang: UiLang) => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function esIdiomaValido(valor: string | null): valor is UiLang {
  return valor === "es" || valor === "en";
}

function detectarIdiomaInicial(): UiLang {
  try {
    const guardado = window.localStorage.getItem(STORAGE_KEY);
    if (esIdiomaValido(guardado)) return guardado;
  } catch {
    // localStorage no disponible: se usa la detección del navegador.
  }
  const navegador = navigator.language || "";
  return navegador.toLowerCase().startsWith("es") ? "es" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<UiLang>(detectarIdiomaInicial);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // La preferencia no se puede persistir; el idioma sigue activo en memoria.
    }
  }, [lang]);

  const setLang = useCallback((siguiente: UiLang) => {
    setLangState(siguiente);
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) => {
      const diccionario = lang === "es" ? es : en;
      let texto: string = diccionario[key];
      if (params) {
        for (const [nombre, valor] of Object.entries(params)) {
          texto = texto.split(`{${nombre}}`).join(String(valor));
        }
      }
      return texto;
    },
    [lang],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ lang, setLang, t }),
    [lang, setLang, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const contexto = useContext(I18nContext);
  if (!contexto) {
    throw new Error("useI18n debe usarse dentro de I18nProvider");
  }
  return contexto;
}
