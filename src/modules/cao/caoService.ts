import { mockApi, ResultadoExclusao } from '../../shared/services/mockApi';
import { Cao, Treinamento, TreinamentoItem, Tutor, Usuario } from '../../shared/types';
import { somarAproveitamentoItens } from '../../shared/utils/calculos';

export interface SessaoResumoCao {
  treinamento: Treinamento;
  responsavelNome: string;
  qtdExercicios: number;
  tentativas: number;
  acertos: number;
  aproveitamento: number | null;
}

export interface FichaCao {
  cao: Cao;
  tutor: Tutor | null;
  sessoes: SessaoResumoCao[];
  totalSessoes: number;
  totalMinutos: number;
  aproveitamentoGeral: number | null;
}

export const caoService = {
  listar(tenantId: string): Promise<Cao[]> {
    return mockApi.listarCaes(tenantId);
  },

  buscarPorId(tenantId: string, id: string): Promise<Cao | null> {
    return mockApi.buscarCaoPorId(tenantId, id);
  },

  criar(tenantId: string, dados: Omit<Cao, 'id' | 'tenantId'>): Promise<Cao> {
    return mockApi.criarCao(tenantId, dados);
  },

  atualizar(
    tenantId: string,
    id: string,
    dados: Omit<Cao, 'id' | 'tenantId'>
  ): Promise<Cao> {
    return mockApi.atualizarCao(tenantId, id, dados);
  },

  removerOuInativar(tenantId: string, id: string): Promise<ResultadoExclusao> {
    return mockApi.removerOuInativarCao(tenantId, id);
  },

  async buscarFichaCompleta(tenantId: string, caoId: string): Promise<FichaCao | null> {
    const cao = await mockApi.buscarCaoPorId(tenantId, caoId);
    if (!cao) return null;

    const [tutores, usuarios, treinamentos, todosItens] = await Promise.all([
      mockApi.listarTutores(tenantId),
      mockApi.listarUsuariosDoTenant(tenantId),
      mockApi.listarTreinamentos(tenantId),
      mockApi.listarTreinamentoItens(tenantId),
    ]);

    const tutor = cao.tutorId
      ? tutores.find((t) => t.id === cao.tutorId) ?? null
      : null;

    const mapaUsuarios = new Map<string, Usuario>(usuarios.map((u) => [u.id, u]));
    const treinamentosDoCao = treinamentos.filter((t) => t.caoId === caoId);

    const itensPorTreino = new Map<string, TreinamentoItem[]>();
    for (const item of todosItens) {
      const lista = itensPorTreino.get(item.treinamentoId) ?? [];
      lista.push(item);
      itensPorTreino.set(item.treinamentoId, lista);
    }

    const todosItensDoCao: TreinamentoItem[] = [];
    const sessoes: SessaoResumoCao[] = treinamentosDoCao.map((t) => {
      const itens = itensPorTreino.get(t.id) ?? [];
      todosItensDoCao.push(...itens);
      const resumo = somarAproveitamentoItens(itens);
      return {
        treinamento: t,
        responsavelNome: mapaUsuarios.get(t.usuarioId)?.nome ?? 'Usuário removido',
        qtdExercicios: itens.length,
        tentativas: resumo.tentativas,
        acertos: resumo.acertos,
        aproveitamento: resumo.aproveitamento,
      };
    });

    const resumoGeral = somarAproveitamentoItens(todosItensDoCao);
    const totalMinutos = treinamentosDoCao.reduce(
      (acc, t) => acc + t.duracaoMinutos,
      0
    );

    return {
      cao,
      tutor,
      sessoes,
      totalSessoes: treinamentosDoCao.length,
      totalMinutos,
      aproveitamentoGeral: resumoGeral.aproveitamento,
    };
  },
};
