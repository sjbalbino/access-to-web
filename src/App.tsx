import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { CabecalhoPdfSync } from "@/components/layout/CabecalhoPdfSync";
import "@/lib/pdfCabecalhoPadrao";
import { TabsProvider } from "@/contexts/TabsContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import Granjas from "./pages/Granjas";
import Culturas from "./pages/Culturas";
import Safras from "./pages/Safras";
import Produtores from "./pages/Produtores";
import Lavouras from "./pages/Lavouras";
import ControleLavoura from "./pages/ControleLavoura";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Unsubscribe from "./pages/Unsubscribe";
import Usuarios from "./pages/Usuarios";
import Tenants from "./pages/Tenants";
import SelecionarEmpresa from "./pages/SelecionarEmpresa";
import ClientesFornecedores from "./pages/ClientesFornecedores";
import Produtos from "./pages/Produtos";
import GruposProdutos from "./pages/GruposProdutos";
import PlanoContasGerencial from "./pages/PlanoContasGerencial";
import UnidadesMedida from "./pages/UnidadesMedida";
import Silos from "./pages/Silos";
import Placas from "./pages/Placas";
import TabelaUmidades from "./pages/TabelaUmidades";
import Ncm from "./pages/Ncm";
import Cfops from "./pages/Cfops";
import EmitentesNfe from "./pages/EmitentesNfe";
import NotasFiscais from "./pages/NotasFiscais";
import NotaFiscalForm from "./pages/NotaFiscalForm";
import Transportadoras from "./pages/Transportadoras";
import VendasProducao from "./pages/VendasProducao";
import VendaProducaoForm from "./pages/VendaProducaoForm";
import RemessasVendaForm from "./pages/RemessasVendaForm";
import Transferencias from "./pages/Transferencias";
import NotasDeposito from "./pages/NotasDeposito";
import LocaisEntrega from "./pages/LocaisEntrega";
import EntradaColheita from "./pages/EntradaColheita";
import DevolucaoDeposito from "./pages/DevolucaoDeposito";
import CompraCereais from "./pages/CompraCereais";
import Relatorios from "./pages/Relatorios";
import AnaliseSafra from "./pages/AnaliseSafra";
import LancamentosFinanceiros from "./pages/LancamentosFinanceiros";
import DreEstrutura from "./pages/DreEstrutura";
import ImportarDados from "./pages/ImportarDados";
import EntradasNfe from "./pages/EntradasNfe";
import ContasReceber from "./pages/ContasReceber";
import ContasPagar from "./pages/ContasPagar";
import ContasBancarias from "./pages/ContasBancarias";
import Estornos from "./pages/Estornos";
import RelatoriosIR from "./pages/RelatoriosIR";
import ConciliacaoBancaria from "./pages/ConciliacaoBancaria";
import ControleParalelo from "./pages/ControleParalelo";
import ControleParaleloConjunto from "./pages/ControleParaleloConjunto";
import ControleParaleloRelatorios from "./pages/ControleParaleloRelatorios";
import NotFound from "./pages/NotFound";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { TicketDepositoPreview } from "@/components/shared/TicketDepositoPreview";
import { ConfirmDialogProvider } from "@/components/ui/confirm-dialog-provider";
import PortalHome from "./pages/portal/Home";
import PortalIndicadores from "./pages/portal/Indicadores";
import PortalContato from "./pages/portal/Contato";
import PortalCampanha from "./pages/portal/Campanha";




// Cadastros auxiliares (granjas, fornecedores, produtos, DRE...) são reaproveitados
// por 60s em vez de recarregados a cada abertura de formulário. Mutações continuam
// invalidando as listas afetadas, então dados alterados aparecem na hora.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, refetchOnWindowFocus: false },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ConfirmDialogProvider>
      <Toaster />
      <Sonner />
      <TicketDepositoPreview />
      <BrowserRouter>
        <AuthProvider>
          <CabecalhoPdfSync />
          <TabsProvider>
            <ErrorBoundary>
            <Routes>
              {/* Portal público */}
              <Route path="/" element={<PortalHome />} />
              <Route path="/indicadores" element={<PortalIndicadores />} />
              <Route path="/contato" element={<PortalContato />} />
              <Route path="/campanha" element={<PortalCampanha />} />

              {/* Autenticação */}
              <Route path="/auth" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/unsubscribe" element={<Unsubscribe />} />

              {/* Sistema */}
              <Route path="/dashboard" element={<ProtectedRoute><Index /></ProtectedRoute>} />
              <Route path="/granjas" element={<ProtectedRoute><Granjas /></ProtectedRoute>} />

              <Route path="/culturas" element={<ProtectedRoute><Culturas /></ProtectedRoute>} />
              <Route path="/safras" element={<ProtectedRoute><Safras /></ProtectedRoute>} />
              <Route path="/produtores" element={<ProtectedRoute><Produtores /></ProtectedRoute>} />
              <Route path="/lavouras" element={<ProtectedRoute><Lavouras /></ProtectedRoute>} />
              <Route path="/controle-lavoura" element={<ProtectedRoute><ControleLavoura /></ProtectedRoute>} />
              <Route path="/entrada-colheita" element={<ProtectedRoute><EntradaColheita /></ProtectedRoute>} />
              <Route path="/clientes-fornecedores" element={<ProtectedRoute><ClientesFornecedores /></ProtectedRoute>} />
              <Route path="/produtos" element={<ProtectedRoute><Produtos /></ProtectedRoute>} />
              <Route path="/grupos-produtos" element={<ProtectedRoute><GruposProdutos /></ProtectedRoute>} />
              <Route path="/plano-contas-gerencial" element={<ProtectedRoute><PlanoContasGerencial /></ProtectedRoute>} />
              <Route path="/unidades-medida" element={<ProtectedRoute><UnidadesMedida /></ProtectedRoute>} />
              <Route path="/silos" element={<ProtectedRoute><Silos /></ProtectedRoute>} />
              <Route path="/placas" element={<ProtectedRoute><Placas /></ProtectedRoute>} />
              <Route path="/tabela-umidades" element={<ProtectedRoute><TabelaUmidades /></ProtectedRoute>} />
              <Route path="/ncm" element={<ProtectedRoute><Ncm /></ProtectedRoute>} />
              <Route path="/cfops" element={<ProtectedRoute><Cfops /></ProtectedRoute>} />
              <Route path="/emitentes-nfe" element={<ProtectedRoute><EmitentesNfe /></ProtectedRoute>} />
              <Route path="/notas-fiscais" element={<ProtectedRoute><NotasFiscais /></ProtectedRoute>} />
              <Route path="/notas-fiscais/nova" element={<ProtectedRoute><NotaFiscalForm /></ProtectedRoute>} />
              <Route path="/notas-fiscais/:id" element={<ProtectedRoute><NotaFiscalForm /></ProtectedRoute>} />
              <Route path="/transportadoras" element={<ProtectedRoute><Transportadoras /></ProtectedRoute>} />
              <Route path="/vendas-producao" element={<ProtectedRoute><VendasProducao /></ProtectedRoute>} />
              <Route path="/vendas-producao/nova" element={<ProtectedRoute><VendaProducaoForm /></ProtectedRoute>} />
              <Route path="/vendas-producao/:id" element={<ProtectedRoute><VendaProducaoForm /></ProtectedRoute>} />
              <Route path="/vendas-producao/:id/remessas" element={<ProtectedRoute><RemessasVendaForm /></ProtectedRoute>} />
              <Route path="/transferencias" element={<ProtectedRoute><Transferencias /></ProtectedRoute>} />
              <Route path="/notas-deposito" element={<ProtectedRoute><NotasDeposito /></ProtectedRoute>} />
              <Route path="/devolucao-deposito" element={<ProtectedRoute><DevolucaoDeposito /></ProtectedRoute>} />
              <Route path="/compra-cereais" element={<ProtectedRoute><CompraCereais /></ProtectedRoute>} />
              <Route path="/entradas-nfe" element={<ProtectedRoute><EntradasNfe /></ProtectedRoute>} />
              <Route path="/relatorios" element={<ProtectedRoute><Relatorios /></ProtectedRoute>} />
              <Route path="/analise-safra" element={<ProtectedRoute><AnaliseSafra /></ProtectedRoute>} />
              <Route path="/relatorios/producao" element={<ProtectedRoute><Relatorios /></ProtectedRoute>} />
              <Route path="/relatorios/comercial" element={<ProtectedRoute><Relatorios /></ProtectedRoute>} />
              <Route path="/relatorios/financeiro" element={<ProtectedRoute><Relatorios /></ProtectedRoute>} />

              <Route path="/lancamentos-financeiros" element={<ProtectedRoute><LancamentosFinanceiros /></ProtectedRoute>} />
              <Route path="/contas-receber" element={<ProtectedRoute><ContasReceber /></ProtectedRoute>} />
              <Route path="/contas-pagar" element={<ProtectedRoute><ContasPagar /></ProtectedRoute>} />
              <Route path="/contas-bancarias" element={<ProtectedRoute><ContasBancarias /></ProtectedRoute>} />
              <Route path="/estornos" element={<ProtectedRoute><Estornos /></ProtectedRoute>} />
              <Route path="/conciliacao-bancaria" element={<ProtectedRoute><ConciliacaoBancaria /></ProtectedRoute>} />
              <Route path="/relatorios-ir" element={<ProtectedRoute><RelatoriosIR /></ProtectedRoute>} />

              <Route path="/dre-estrutura" element={<ProtectedRoute><DreEstrutura /></ProtectedRoute>} />

              <Route path="/locais-entrega" element={<ProtectedRoute><LocaisEntrega /></ProtectedRoute>} />
              <Route path="/importar-dados" element={<ProtectedRoute requireAdmin><ImportarDados /></ProtectedRoute>} />
              <Route path="/controle-paralelo" element={<ProtectedRoute><ControleParalelo /></ProtectedRoute>} />
              <Route path="/controle-paralelo/relatorios" element={<ProtectedRoute><ControleParaleloRelatorios /></ProtectedRoute>} />
              <Route path="/controle-paralelo/:id" element={<ProtectedRoute><ControleParaleloConjunto /></ProtectedRoute>} />
              <Route path="/usuarios" element={<ProtectedRoute requireAdmin><Usuarios /></ProtectedRoute>} />
              <Route path="/tenants" element={<ProtectedRoute requireSuperAdmin><Tenants /></ProtectedRoute>} />
              <Route path="/selecionar-empresa" element={<ProtectedRoute><SelecionarEmpresa /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </ErrorBoundary>
          </TabsProvider>
        </AuthProvider>
      </BrowserRouter>
      </ConfirmDialogProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
