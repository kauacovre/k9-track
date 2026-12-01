import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertMessage,
  Badge,
  EmptyState,
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import { mockApi } from '../../../shared/services/mockApi';
import { Cao, StatusAtivo, Tutor } from '../../../shared/types';
import { useAuth } from '../../auth/AuthContext';
import { caoService } from '../caoService';

export function CaoListPage() {
  const { tenantId, versaoDados } = useAuth();
  const [caes, setCaes] = useState<Cao[]>([]);
  const [tutores, setTutores] = useState<Tutor[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<'TODOS' | StatusAtivo>('TODOS');
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState<{
    tipo: 'success' | 'warning' | 'error';
    texto: string;
  } | null>(null);

  async function carregar() {
    if (!tenantId) return;
    setCarregando(true);
    try {
      const [listaCaes, listaTutores] = await Promise.all([
        caoService.listar(tenantId),
        mockApi.listarTutores(tenantId),
      ]);
      setCaes(listaCaes);
      setTutores(listaTutores);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [tenantId, versaoDados]);

  const mapaTutores = useMemo(
    () => new Map(tutores.map((t) => [t.id, t.nome])),
    [tutores]
  );

  const caesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return caes.filter((c) => {
      if (filtroStatus !== 'TODOS' && c.status !== filtroStatus) return false;
      if (!termo) return true;
      return (
        c.nome.toLowerCase().includes(termo) ||
        c.raca.toLowerCase().includes(termo) ||
        (c.especialidade ?? '').toLowerCase().includes(termo)
      );
    });
  }, [caes, busca, filtroStatus]);

  async function handleRemoverOuInativar(cao: Cao) {
    if (!tenantId) return;
    const confirmado = window.confirm(
      `Deseja remover/inativar "${cao.nome}"? Caso existam treinamentos registrados, o cão será apenas inativado para preservar o histórico.`
    );
    if (!confirmado) return;

    try {
      const resultado = await caoService.removerOuInativar(tenantId, cao.id);
      setMensagem({
        tipo: resultado.acao === 'INATIVADO' ? 'warning' : 'success',
        texto: resultado.mensagem,
      });
      await carregar();
    } catch (err) {
      setMensagem({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'Erro ao atualizar cão.',
      });
    }
  }

  return (
    <div>
      <PageHeader
        title="Cães"
        subtitle="Cadastro, acompanhamento individual e status dos cães da organização."
        actions={
          <Link
            to="/caes/novo"
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
          >
            + Novo cão
          </Link>
        }
      />

      {mensagem && (
        <div className="mb-4">
          <AlertMessage
            type={mensagem.tipo}
            message={mensagem.texto}
            onClose={() => setMensagem(null)}
          />
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, raça ou especialidade..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
        />

        <select
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value as 'TODOS' | StatusAtivo)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <option value="TODOS">Todos os status</option>
          <option value="ATIVO">Somente ativos</option>
          <option value="INATIVO">Somente inativos</option>
        </select>
      </div>

      {carregando ? (
        <LoadingState texto="Carregando cães..." />
      ) : caesFiltrados.length === 0 ? (
        <EmptyState
          title="Nenhum cão encontrado"
          description="Ajuste os filtros ou cadastre um novo cão para começar os registros de treinamento."
          action={
            <Link
              to="/caes/novo"
              className="inline-block px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold"
            >
              Cadastrar cão
            </Link>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Cão</th>
                  <th className="px-4 py-3 text-left font-semibold">Raça / Sexo</th>
                  <th className="px-4 py-3 text-left font-semibold">Especialidade</th>
                  <th className="px-4 py-3 text-left font-semibold">Tutor</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {caesFiltrados.map((cao) => (
                  <tr key={cao.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link
                        to={`/caes/${cao.id}`}
                        className="font-semibold text-slate-900 hover:text-amber-700"
                      >
                        {cao.nome}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {cao.raca} • {cao.sexo}
                    </td>
                    <td className="px-4 py-3 text-slate-600 capitalize">
                      {cao.especialidade ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {cao.tutorId ? mapaTutores.get(cao.tutorId) ?? '—' : 'Sem tutor'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={cao.status === 'ATIVO' ? 'success' : 'neutral'}>
                        {cao.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <Link
                        to={`/caes/${cao.id}`}
                        className="text-sky-700 hover:text-sky-900 font-medium"
                      >
                        Ficha
                      </Link>
                      <Link
                        to={`/caes/${cao.id}/editar`}
                        className="text-slate-700 hover:text-slate-950 font-medium"
                      >
                        Editar
                      </Link>
                      {cao.status === 'ATIVO' && (
                        <button
                          type="button"
                          onClick={() => handleRemoverOuInativar(cao)}
                          className="text-red-600 hover:text-red-800 font-medium cursor-pointer"
                        >
                          Inativar/Excluir
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
