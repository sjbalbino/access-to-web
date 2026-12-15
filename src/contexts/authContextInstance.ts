import { createContext } from "react";
import type { AuthContextType } from "./AuthContext";

/**
 * O contexto fica em um arquivo próprio, sem dependências além do React, para
 * não ser recriado quando AuthContext.tsx é recarregado em desenvolvimento.
 * Se fosse recriado, o provider antigo e o useAuth novo deixariam de se
 * enxergar ("useAuth must be used within an AuthProvider").
 */
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
