import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UsuarioComTenant } from '../../../shared/services/mockApi';
import { useAuth } from '../AuthContext';
import { authService } from '../authService';

export function LoginPage() {
  const { usuario, loginPorUsuarioId, loginPorEmail } = useAuth();
  const navigate = useNavigate();

  const [usuariosDemo, setUsuariosDemo] = useState<UsuarioComTenant[]>([]);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (usuario) {
      navigate('/dashboard', { replace: true });
    }
  }, [usuario, navigate]);

  useEffect(() => {
    authService.listarUsuariosDisponiveis().then(setUsuariosDemo);
  }, []);

  async function handleLoginRapido(usuarioId: string) {
    setErro(null);
    setEnviando(true);
    try {
      await loginPorUsuarioId(usuarioId);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao entrar.');
    } finally {
      setEnviando(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await loginPorEmail(email, senha);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao entrar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        {/* Coluna Esquerda: Acesso rápido multi-tenant */}
        <div className="bg-slate-900 text-white p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-lg">
                K9
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">K9 Track</h1>
                <p className="text-xs text-slate-400">
                  Gestão e Análise de Treinamentos Caninos
                </p>
              </div>
            </div>

            <p className="mt-6 text-sm text-slate-300 leading-relaxed">
              Protótipo de frontend com isolamento simulado por organização (
              <span className="font-mono text-amber-400">tenant_id</span>). Selecione um
              usuário abaixo para testar o fluxo imediatamente:
            </p>

            <div className="mt-5 space-y-3">
              {usuariosDemo.map(({ usuario: u, tenant: t }) => (
                <button
                  key={u.id}
                  type="button"
                  disabled={enviando}
                  onClick={() => handleLoginRapido(u.id)}
                  className="w-full text-left p-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-amber-400/60 transition cursor-pointer disabled:opacity-60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white">{u.nome}</span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        u.perfil === 'ADMIN'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                          : 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                      }`}
                    >
                      {u.perfil}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-300">{t.nome}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400 font-mono">
                    {u.email}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-[11px] text-slate-400">
            Cada usuário visualiza e altera apenas os dados do seu próprio tenant.
          </p>
        </div>

        {/* Coluna Direita: Login por e-mail + qualquer senha */}
        <div className="p-8 flex flex-col justify-center">
          <h2 className="text-xl font-bold text-slate-900">Entrar com e-mail</h2>
          <p className="mt-1 text-sm text-slate-500">
            Use um dos e-mails de teste ao lado e qualquer senha.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                E-mail
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="treinador.a@canilpolicial.gov.br"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              />
            </div>

            <div>
              <label
                htmlFor="senha"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Senha (simulada)
              </label>
              <input
                id="senha"
                type="password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Qualquer senha"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              />
            </div>

            {erro && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                {erro}
              </div>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="w-full rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 text-sm transition cursor-pointer disabled:opacity-60"
            >
              {enviando ? 'Entrando...' : 'Entrar no sistema'}
            </button>
          </form>

          <div className="mt-6 rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
            <strong>Modo demonstração:</strong> dados armazenados em{' '}
            <code className="font-mono text-slate-800">localStorage</code> sem
            autenticação real.
          </div>
        </div>
      </div>
    </div>
  );
}
