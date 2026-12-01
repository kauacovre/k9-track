import { mockApi, ResultadoExclusao } from '../../shared/services/mockApi';
import { Categoria, Exercicio } from '../../shared/types';

export const exercicioService = {
  listarCategorias(tenantId: string): Promise<Categoria[]> {
    return mockApi.listarCategorias(tenantId);
  },

  criarCategoria(tenantId: string, nome: string): Promise<Categoria> {
    return mockApi.criarCategoria(tenantId, nome);
  },

  atualizarCategoria(
    tenantId: string,
    id: string,
    nome: string
  ): Promise<Categoria> {
    return mockApi.atualizarCategoria(tenantId, id, nome);
  },

  excluirCategoria(tenantId: string, id: string): Promise<void> {
    return mockApi.excluirCategoria(tenantId, id);
  },

  listarExercicios(tenantId: string): Promise<Exercicio[]> {
    return mockApi.listarExercicios(tenantId);
  },

  buscarExercicioPorId(tenantId: string, id: string): Promise<Exercicio | null> {
    return mockApi.buscarExercicioPorId(tenantId, id);
  },

  criarExercicio(
    tenantId: string,
    dados: Omit<Exercicio, 'id' | 'tenantId'>
  ): Promise<Exercicio> {
    return mockApi.criarExercicio(tenantId, dados);
  },

  atualizarExercicio(
    tenantId: string,
    id: string,
    dados: Omit<Exercicio, 'id' | 'tenantId'>
  ): Promise<Exercicio> {
    return mockApi.atualizarExercicio(tenantId, id, dados);
  },

  removerOuInativarExercicio(
    tenantId: string,
    id: string
  ): Promise<ResultadoExclusao> {
    return mockApi.removerOuInativarExercicio(tenantId, id);
  },
};
