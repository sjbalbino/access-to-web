import { createContext } from 'react';
import type { ConfirmFn } from './confirm-dialog-provider';

/** Contexto em arquivo próprio (só React) para sobreviver a recarregamentos do provider. */
export const ConfirmContext = createContext<ConfirmFn | null>(null);
