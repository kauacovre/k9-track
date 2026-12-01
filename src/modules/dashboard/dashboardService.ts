import { mockApi } from '../../shared/services/mockApi';
import { Cao, Exercicio, Treinamento, TreinamentoItem } from '../../shared/types';
import {
  calcularAproveitamento,
  somarAproveitamentoItens,
} from '../../shared/utils/calculos';

export interface FiltrosDashboard {
  caoId: string;
  exercicioId: string;
  dataInicio: string;
  dataFim: string;
}

export interface PontoSemanal {
  semanaChave: string;
  semanaLabel: string;
  aproveitamento: number;
  acertos: number;
  tentativas: number;
  sessoes: number;
}

export interface DesempenhoExercicio {
  exercicioId: string;
  exercicioNome: string;
  categoriaNome: string;
  aproveitamento: number;
  acertos: number;
  tentativas: number;
  registros: number;
  concentracaoMedia: number;
}

export interface DadosDashboard {
  caes: Cao[];
  exercicios: Exercicio[];
  sessoesRealizadas: number;
  exerciciosRegistrados: number;
  taxaAcertos: number | null;
  totalAcertos: number;
  totalTentativas: number;
  totalMinutos: number;
  evolucaoSemanal: PontoSemanal[];
  aproveitamentoPorExercicio: DesempenhoExercicio[];
  melhorDesempenho: DesempenhoExercicio | null;
  pontoDeAtencao: DesempenhoExercicio | null;
}

function obterInicioSemanaISO(dataISO: string): string {
  const [ano, mes, dia] = dataISO.split('-').map(Number);
  const dt = new Date(ano, mes - 1, dia);
  // Ajusta para segunda-feira daquela semana
  const diaSemana = dt.getDay(); // 0=dom, 1=seg...
  const diffParaSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
  dt.setDate(dt.getDate() + diffParaSegunda);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatarLabelSemana(segundaISO: string): string {
  const [, mes, dia] = segundaISO.split('-');
  return `Sem. ${dia}/${mes}`;
}

export const dashboardService = {
  async carregarIndicadores(
    tenantId: string,
    filtros: FiltrosDashboard
  ): Promise<DadosDashboard> {
    const [caes, exercicios, categorias, treinamentos, todosItens] =
      await Promise.all([
        mockApi.listarCaes(tenantId),
        mockApi.listarExercicios(tenantId),
        mockApi.listarCategorias(tenantId),
        mockApi.listarTreinamentos(tenantId),
        mockApi.listarTreinamentoItens(tenantId),
      ]);

    const mapaExercicios = new Map(exercicios.map((e) => [e.id, e]));
    const mapaCategorias = new Map(categorias.map((c) => [c.id, c.nome]));

    // 1. Filtra sessões por cão e período
    const sessoesPorPeriodoECao = treinamentos.filter((t) => {
      if (filtros.caoId && t.caoId !== filtros.caoId) return false;
      if (filtros.dataInicio && t.data < filtros.dataInicio) return false;
      if (filtros.dataFim && t.data > filtros.dataFim) return false;
      return true;
    });

    const mapaSessoes = new Map<string, Treinamento>(
      sessoesPorPeriodoECao.map((t) => [t.id, t])
    );

    // 2. Filtra itens pertencentes às sessões e (opcionalmente) ao exercício escolhido
    const itensFiltrados: TreinamentoItem[] = todosItens.filter((item) => {
      if (!mapaSessoes.has(item.treinamentoId)) return false;
      if (filtros.exercicioId && item.exercicioId !== filtros.exercicioId) {
        return false;
      }
      return true;
    });

    // Quando filtro de exercício está ativo, considera apenas sessões que contêm aquele exercício
    const sessoesEfetivas = filtros.exercicioId
      ? sessoesPorPeriodoECao.filter((s) =>
          itensFiltrados.some((i) => i.treinamentoId === s.id)
        )
      : sessoesPorPeriodoECao;

    const resumoGeral = somarAproveitamentoItens(itensFiltrados);
    const totalMinutos = sessoesEfetivas.reduce(
      (acc, s) => acc + s.duracaoMinutos,
      0
    );

    // 3. Série semanal (evolução do aproveitamento)
    const gruposSemana = new Map<
      string,
      { acertos: number; tentativas: number; sessaoIds: Set<string> }
    >();

    for (const item of itensFiltrados) {
      const sessao = mapaSessoes.get(item.treinamentoId);
      if (!sessao) continue;
      const chave = obterInicioSemanaISO(sessao.data);
      const atual = gruposSemana.get(chave) ?? {
        acertos: 0,
        tentativas: 0,
        sessaoIds: new Set<string>(),
      };
      atual.acertos += item.acertos;
      atual.tentativas += item.tentativas;
      atual.sessaoIds.add(sessao.id);
      gruposSemana.set(chave, atual);
    }

    const evolucaoSemanal: PontoSemanal[] = Array.from(gruposSemana.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([semanaChave, dados]) => {
        const aprov = calcularAproveitamento(dados.acertos, dados.tentativas);
        if (aprov === null) return null;
        return {
          semanaChave,
          semanaLabel: formatarLabelSemana(semanaChave),
          aproveitamento: Number(aprov.toFixed(1)),
          acertos: dados.acertos,
          tentativas: dados.tentativas,
          sessoes: dados.sessaoIds.size,
        };
      })
      .filter((p): p is PontoSemanal => p !== null);

    // 4. Aproveitamento por exercício
    const gruposExercicio = new Map<
      string,
      {
        acertos: number;
        tentativas: number;
        registros: number;
        somaConcentracao: number;
      }
    >();

    for (const item of itensFiltrados) {
      const atual = gruposExercicio.get(item.exercicioId) ?? {
        acertos: 0,
        tentativas: 0,
        registros: 0,
        somaConcentracao: 0,
      };
      atual.acertos += item.acertos;
      atual.tentativas += item.tentativas;
      atual.registros += 1;
      atual.somaConcentracao += item.concentracao;
      gruposExercicio.set(item.exercicioId, atual);
    }

    const aproveitamentoPorExercicio: DesempenhoExercicio[] = Array.from(
      gruposExercicio.entries()
    )
      .map(([exercicioId, dados]) => {
        const aprov = calcularAproveitamento(dados.acertos, dados.tentativas);
        if (aprov === null) return null;
        const ex = mapaExercicios.get(exercicioId);
        return {
          exercicioId,
          exercicioNome: ex?.nome ?? 'Exercício removido',
          categoriaNome: ex
            ? mapaCategorias.get(ex.categoriaId) ?? 'Sem categoria'
            : '—',
          aproveitamento: Number(aprov.toFixed(1)),
          acertos: dados.acertos,
          tentativas: dados.tentativas,
          registros: dados.registros,
          concentracaoMedia: Number(
            (dados.somaConcentracao / dados.registros).toFixed(1)
          ),
        };
      })
      .filter((d): d is DesempenhoExercicio => d !== null)
      .sort((a, b) => b.aproveitamento - a.aproveitamento);

    const melhorDesempenho =
      aproveitamentoPorExercicio.length > 0 ? aproveitamentoPorExercicio[0] : null;

    const pontoDeAtencao =
      aproveitamentoPorExercicio.length > 1
        ? aproveitamentoPorExercicio[aproveitamentoPorExercicio.length - 1]
        : aproveitamentoPorExercicio.length === 1
          ? aproveitamentoPorExercicio[0]
          : null;

    return {
      caes,
      exercicios,
      sessoesRealizadas: sessoesEfetivas.length,
      exerciciosRegistrados: itensFiltrados.length,
      taxaAcertos: resumoGeral.aproveitamento,
      totalAcertos: resumoGeral.acertos,
      totalTentativas: resumoGeral.tentativas,
      totalMinutos,
      evolucaoSemanal,
      aproveitamentoPorExercicio,
      melhorDesempenho,
      pontoDeAtencao,
    };
  },
};
