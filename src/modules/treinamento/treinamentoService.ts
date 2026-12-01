import { mockApi, NovoTreinamentoPayload } from '../../shared/services/mockApi';
import {
  Cao,
  Categoria,
  Exercicio,
  Treinamento,
  TreinamentoItem,
  Usuario,
} from '../../shared/types';
import {
  calcularAproveitamento,
  somarAproveitamentoItens,
} from '../../shared/utils/calculos';

export interface TreinamentoResumo {
  treinamento: Treinamento;
  caoNome: string;
  responsavelNome: string;
  qtdExercicios: number;
  tentativas: number;
  acertos: number;
  aproveitamento: number | null;
}

export interface ItemTreinamentoDetalhado {
  item: TreinamentoItem;
  exercicioNome: string;
  categoriaNome: string;
  aproveitamento: number | null;
}

export interface TreinamentoDetalhado {
  treinamento: Treinamento;
  cao: Cao | null;
  responsavel: Usuario | null;
  itens: ItemTreinamentoDetalhado[];
  totalTentativas: number;
  totalAcertos: number;
  aproveitamentoGeral: number | null;
}

export interface DadosFormularioTreinamento {
  caesAtivos: Cao[];
  usuarios: Usuario[];
  categorias: Categoria[];
  exerciciosAtivos: Exercicio[];
}

export const treinamentoService = {
  async listarResumos(tenantId: string): Promise<{
    sessoes: TreinamentoResumo[];
    caes: Cao[];
  }> {
    const [treinamentos, itens, caes, usuarios] = await Promise.all([
      mockApi.listarTreinamentos(tenantId),
      mockApi.listarTreinamentoItens(tenantId),
      mockApi.listarCaes(tenantId),
      mockApi.listarUsuariosDoTenant(tenantId),
    ]);

    const mapaCaes = new Map(caes.map((c) => [c.id, c.nome]));
    const mapaUsuarios = new Map(usuarios.map((u) => [u.id, u.nome]));
    const itensPorTreino = new Map<string, TreinamentoItem[]>();

    for (const item of itens) {
      const lista = itensPorTreino.get(item.treinamentoId) ?? [];
      lista.push(item);
      itensPorTreino.set(item.treinamentoId, lista);
    }

    const sessoes: TreinamentoResumo[] = treinamentos.map((t) => {
      const listaItens = itensPorTreino.get(t.id) ?? [];
      const resumo = somarAproveitamentoItens(listaItens);
      return {
        treinamento: t,
        caoNome: mapaCaes.get(t.caoId) ?? 'Cão removido',
        responsavelNome: mapaUsuarios.get(t.usuarioId) ?? 'Usuário removido',
        qtdExercicios: listaItens.length,
        tentativas: resumo.tentativas,
        acertos: resumo.acertos,
        aproveitamento: resumo.aproveitamento,
      };
    });

    return { sessoes, caes };
  },

  async carregarDadosFormulario(
    tenantId: string
  ): Promise<DadosFormularioTreinamento> {
    const [caes, usuarios, categorias, exercicios] = await Promise.all([
      mockApi.listarCaes(tenantId),
      mockApi.listarUsuariosDoTenant(tenantId),
      mockApi.listarCategorias(tenantId),
      mockApi.listarExercicios(tenantId),
    ]);

    return {
      caesAtivos: caes.filter((c) => c.status === 'ATIVO'),
      usuarios,
      categorias,
      exerciciosAtivos: exercicios.filter((e) => e.ativo),
    };
  },

  criar(tenantId: string, payload: NovoTreinamentoPayload) {
    return mockApi.criarTreinamento(tenantId, payload);
  },

  async buscarDetalhes(
    tenantId: string,
    treinamentoId: string
  ): Promise<TreinamentoDetalhado | null> {
    const resultado = await mockApi.buscarTreinamentoPorId(tenantId, treinamentoId);
    if (!resultado) return null;

    const [caes, usuarios, exercicios, categorias] = await Promise.all([
      mockApi.listarCaes(tenantId),
      mockApi.listarUsuariosDoTenant(tenantId),
      mockApi.listarExercicios(tenantId),
      mockApi.listarCategorias(tenantId),
    ]);

    const cao = caes.find((c) => c.id === resultado.treinamento.caoId) ?? null;
    const responsavel =
      usuarios.find((u) => u.id === resultado.treinamento.usuarioId) ?? null;
    const mapaEx = new Map(exercicios.map((e) => [e.id, e]));
    const mapaCat = new Map(categorias.map((c) => [c.id, c.nome]));

    const itensDetalhados: ItemTreinamentoDetalhado[] = resultado.itens.map((item) => {
      const ex = mapaEx.get(item.exercicioId);
      return {
        item,
        exercicioNome: ex?.nome ?? 'Exercício removido',
        categoriaNome: ex ? mapaCat.get(ex.categoriaId) ?? 'Sem categoria' : '—',
        aproveitamento: calcularAproveitamento(item.acertos, item.tentativas),
      };
    });

    const resumo = somarAproveitamentoItens(resultado.itens);

    return {
      treinamento: resultado.treinamento,
      cao,
      responsavel,
      itens: itensDetalhados,
      totalTentativas: resumo.tentativas,
      totalAcertos: resumo.acertos,
      aproveitamentoGeral: resumo.aproveitamento,
    };
  },
};
