import { mockApi } from '../../shared/services/mockApi';
import { Tutor } from '../../shared/types';

export const tutorService = {
  listar(tenantId: string): Promise<Tutor[]> {
    return mockApi.listarTutores(tenantId);
  },

  buscarPorId(tenantId: string, id: string): Promise<Tutor | null> {
    return mockApi.buscarTutorPorId(tenantId, id);
  },

  criar(tenantId: string, dados: Omit<Tutor, 'id' | 'tenantId'>): Promise<Tutor> {
    return mockApi.criarTutor(tenantId, dados);
  },

  atualizar(
    tenantId: string,
    id: string,
    dados: Omit<Tutor, 'id' | 'tenantId'>
  ): Promise<Tutor> {
    return mockApi.atualizarTutor(tenantId, id, dados);
  },

  excluir(tenantId: string, id: string): Promise<void> {
    return mockApi.excluirTutor(tenantId, id);
  },
};
