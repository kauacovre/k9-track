import { mockApi, UsuarioComTenant } from '../../shared/services/mockApi';
import { Usuario } from '../../shared/types';

export const authService = {
  listarUsuariosDisponiveis(): Promise<UsuarioComTenant[]> {
    return mockApi.listarUsuariosParaLogin();
  },

  loginPorUsuarioId(usuarioId: string): Promise<UsuarioComTenant> {
    return mockApi.loginPorUsuarioId(usuarioId);
  },

  loginPorEmail(email: string, senha: string): Promise<UsuarioComTenant> {
    return mockApi.loginPorEmail(email, senha);
  },

  obterSessaoAtual(): Promise<UsuarioComTenant | null> {
    return mockApi.obterSessaoAtual();
  },

  logout(): Promise<void> {
    return mockApi.logout();
  },

  listarUsuariosDoTenant(tenantId: string): Promise<Usuario[]> {
    return mockApi.listarUsuariosDoTenant(tenantId);
  },

  restaurarDadosDeExemplo(): Promise<void> {
    return mockApi.restaurarDadosDeExemplo();
  },
};
