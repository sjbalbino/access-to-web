/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  to?: string
  displayName?: string
  previewData?: Record<string, any>
}

import { template as cadastroRecebidoUsuario } from './cadastro-recebido-usuario.tsx'
import { template as cadastroRecebidoAdmin } from './cadastro-recebido-admin.tsx'
import { template as acessoLiberado } from './acesso-liberado.tsx'
import { template as avisoSuperAdmin } from './aviso-superadmin.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'cadastro-recebido-usuario': cadastroRecebidoUsuario,
  'cadastro-recebido-admin': cadastroRecebidoAdmin,
  'acesso-liberado': acessoLiberado,
  'aviso-superadmin': avisoSuperAdmin,
}
