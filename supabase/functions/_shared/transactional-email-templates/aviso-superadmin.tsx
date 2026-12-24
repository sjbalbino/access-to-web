/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import {
  Body, Button, Container, Head, Heading, Html, Preview, Section, Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

const SITE_NAME = 'AgroGestão'
const APP_URL = 'https://sisagro.app/usuarios'

interface Props {
  adminNome?: string
  tipo?: 'demo' | 'lead' | 'cadastro'
  nome?: string
  email?: string
  telefone?: string
  empresa?: string
  mensagem?: string
}

const tituloPorTipo = (tipo?: string) => {
  if (tipo === 'demo') return 'Alguém está testando a demonstração'
  if (tipo === 'cadastro') return 'Novo cadastro aguardando liberação'
  return 'Novo contato pelo portal'
}

const AvisoSuperAdmin = ({ adminNome, tipo, nome, email, telefone, empresa, mensagem }: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>{tituloPorTipo(tipo)} no {SITE_NAME}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={brandBar} />
        <Heading style={h1}>
          {adminNome ? `Olá, ${adminNome}` : 'Olá, Super Administrador'}
        </Heading>
        <Text style={text}>
          {tituloPorTipo(tipo)} no <strong>{SITE_NAME}</strong>.
          {tipo === 'demo'
            ? ' Entre em contato para apresentar o sistema e fechar a contratação.'
            : ' Acesse o painel para acompanhar e dar o próximo passo.'}
        </Text>

        <Section style={card}>
          <Text style={cardLabel}>Nome</Text>
          <Text style={cardValue}>{nome || '(não informado)'}</Text>
          <Text style={cardLabel}>E-mail</Text>
          <Text style={cardValue}>{email || '—'}</Text>
          {telefone ? (
            <>
              <Text style={cardLabel}>WhatsApp / Telefone</Text>
              <Text style={cardValue}>{telefone}</Text>
            </>
          ) : null}
          {empresa ? (
            <>
              <Text style={cardLabel}>Empresa / Fazenda</Text>
              <Text style={cardValue}>{empresa}</Text>
            </>
          ) : null}
          {mensagem ? (
            <>
              <Text style={cardLabel}>Mensagem</Text>
              <Text style={cardValue}>{mensagem}</Text>
            </>
          ) : null}
        </Section>

        <Section style={{ textAlign: 'center', margin: '28px 0' }}>
          <Button href={APP_URL} style={button}>
            Abrir o sistema
          </Button>
        </Section>

        <Text style={textMuted}>
          Ou copie e cole este endereço no navegador:<br />
          <span style={{ color: '#16a34a' }}>{APP_URL}</span>
        </Text>

        <Text style={footer}>Equipe {SITE_NAME}</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: AvisoSuperAdmin,
  subject: (data: Record<string, any>) =>
    `${tituloPorTipo(data?.tipo)} — ${data?.nome || data?.email || 'SisAgro'}`,
  displayName: 'Aviso ao super admin (demo/lead)',
  previewData: {
    adminNome: 'Maria',
    tipo: 'demo',
    nome: 'João Silva',
    email: 'joao@exemplo.com',
    telefone: '(55) 99999-0000',
    empresa: 'Fazenda Boa Vista',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px', margin: '0 auto' }
const brandBar = { height: '4px', backgroundColor: '#16a34a', borderRadius: '4px', margin: '0 0 24px' }
const h1 = { fontSize: '22px', fontWeight: 'bold', color: '#14532d', margin: '0 0 16px' }
const text = { fontSize: '14px', color: '#374151', lineHeight: '1.6', margin: '0 0 16px' }
const textMuted = { fontSize: '12px', color: '#6b7280', lineHeight: '1.5', margin: '0 0 16px', wordBreak: 'break-all' as const }
const card = {
  backgroundColor: '#f0fdf4',
  border: '1px solid #bbf7d0',
  borderRadius: '8px',
  padding: '16px 20px',
  margin: '0 0 20px',
}
const cardLabel = { fontSize: '11px', color: '#15803d', textTransform: 'uppercase' as const, fontWeight: 'bold', letterSpacing: '0.5px', margin: '0 0 2px' }
const cardValue = { fontSize: '15px', color: '#111827', margin: '0 0 12px', fontWeight: 500 }
const button = {
  backgroundColor: '#16a34a',
  color: '#ffffff',
  padding: '12px 28px',
  borderRadius: '6px',
  textDecoration: 'none',
  fontSize: '15px',
  fontWeight: 'bold',
  display: 'inline-block',
}
const footer = { fontSize: '12px', color: '#9ca3af', margin: '32px 0 0' }
