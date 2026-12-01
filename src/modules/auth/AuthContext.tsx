import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Tenant, Usuario } from '../../shared/types';
import { authService } from './authService';

interface AuthContextValue {
  usuario: Usuario | null;
  tenant: Tenant | null;
  tenantId: string | null;
  carregando: boolean;
  versaoDados: number;
  loginPorUsuarioId: (usuarioId: string) => Promise<void>;
  loginPorEmail: (email: string, senha: string) => Promise<void>;
  logout: () => Promise<void>;
  restaurarDadosDeExemplo: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [versaoDados, setVersaoDados] = useState(0);

  useEffect(() => {
    let ativo = true;
    authService
      .obterSessaoAtual()
      .then((sessao) => {
        if (!ativo) return;
        if (sessao) {
          setUsuario(sessao.usuario);
          setTenant(sessao.tenant);
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const loginPorUsuarioId = useCallback(async (usuarioId: string) => {
    const sessao = await authService.loginPorUsuarioId(usuarioId);
    setUsuario(sessao.usuario);
    setTenant(sessao.tenant);
  }, []);

  const loginPorEmail = useCallback(async (email: string, senha: string) => {
    const sessao = await authService.loginPorEmail(email, senha);
    setUsuario(sessao.usuario);
    setTenant(sessao.tenant);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUsuario(null);
    setTenant(null);
  }, []);

  const restaurarDadosDeExemplo = useCallback(async () => {
    await authService.restaurarDadosDeExemplo();
    const sessao = await authService.obterSessaoAtual();
    if (sessao) {
      setUsuario(sessao.usuario);
      setTenant(sessao.tenant);
    }
    setVersaoDados((v) => v + 1);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        usuario,
        tenant,
        tenantId: usuario?.tenantId ?? null,
        carregando,
        versaoDados,
        loginPorUsuarioId,
        loginPorEmail,
        logout,
        restaurarDadosDeExemplo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }
  return ctx;
}
