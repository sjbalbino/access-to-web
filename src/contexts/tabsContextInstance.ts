import { createContext } from "react";
import type { TabsContextType } from "./TabsContext";

/** Contexto em arquivo próprio (só React) para sobreviver a recarregamentos de TabsContext.tsx. */
export const TabsContext = createContext<TabsContextType | null>(null);
