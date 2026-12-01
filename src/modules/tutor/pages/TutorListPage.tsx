import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertMessage,
  EmptyState,
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import { mockApi } from '../../../shared/services/mockApi';
import { Cao, Tutor } from '../../../shared/types';
import { useAuth } from '../../auth/AuthContext';
import { tutorService } from '../tutorService';

export function TutorListPage() {
  const { tenantId, versaoDados } = useAuth();
  const [tutores, setTutores] = useState<Tutor[]>([]);
  const [caes, setCaes] = useState<Cao[]>([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState<{
    tipo: 'success' | 'error';
    texto: string;
  } | null>(null);

  async function carregar() {
    if (!tenantId) return;
    setCarregando(true);
    try {
      const [listaTutores, listaCaes] = await Promise.all([
        tutorService.listar(tenantId),
        mockApi.listarCaes(tenantId),
      ]);
      setTutores(listaTutores);
      setCaes(listaCaes);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [tenantId, versaoDados]);

  const caesPorTutor = useMemo(() => {
    const mapa = new Map<string, string[]>();
    for (const c of caes) {
      if (!c.tutorId) continue;
      const lista = mapa.get(c.tutorId) ?? [];
      lista.push(c.nome);
      mapa.set(c.tutorId, lista);
    }
    return mapa;
  }, [caes]);

  const tutoresFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return tutores;
    return tutores.filter(
      (t) =>
        t.nome.toLowerCase().includes(termo) ||
        t.email.toLowerCase().includes(termo) ||
        t.telefone.toLowerCase().includes(termo) ||
        t.documento.toLowerCase().includes(termo)
    );
  }, [tutores, busca]);

  async function handleExcluir(tutor: Tutor) {
    if (!tenantId) return;
    const confirmou = window.confirm(
      `Excluir o tutor "${tutor.nome}"? Cães vinculados continuarão cadastrados sem tutor.`
    );
    if (!confirmou) return;

    try {
      await tutorService.excluir(tenantId, tutor.id);
      setMensagem({ tipo: 'success', texto: 'Tutor excluído com sucesso.' });
      await carregar();
    } catch (err) {
      setMensagem({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'Erro ao excluir tutor.',
      });
    }
  }

  return (
    <div>
      <PageHeader
        title="Tutores"
        subtitle="Cadastro opcional de tutores ou unidades responsáveis pelos cães."
        actions={
          <Link
            to="/tutores/novo"
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
          >
            + Novo tutor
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

      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5">
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, e-mail, telefone ou documento..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      {carregando ? (
        <LoadingState texto="Carregando tutores..." />
      ) : tutoresFiltrados.length === 0 ? (
        <EmptyState
          title="Nenhum tutor encontrado"
          description="Cadastre um tutor para vinculá-lo opcionalmente aos cães da organização."
          action={
            <Link
              to="/tutores/novo"
              className="inline-block px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold"
            >
              Cadastrar tutor
            </Link>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Nome</th>
                  <th className="px-4 py-3 text-left font-semibold">Contato</th>
                  <th className="px-4 py-3 text-left font-semibold">Documento</th>
                  <th className="px-4 py-3 text-left font-semibold">Cães vinculados</th>
                  <th className="px-4 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {tutoresFiltrados.map((tutor) => {
                  const vinculados = caesPorTutor.get(tutor.id) ?? [];
                  return (
                    <tr key={tutor.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{tutor.nome}</div>
                        {tutor.observacoes && (
                          <div className="text-xs text-slate-500 line-clamp-1">
                            {tutor.observacoes}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{tutor.telefone || '—'}</div>
                        <div className="text-xs text-slate-500">{tutor.email || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {tutor.documento || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {vinculados.length > 0 ? vinculados.join(', ') : 'Nenhum'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                        <Link
                          to={`/tutores/${tutor.id}/editar`}
                          className="text-slate-700 hover:text-slate-950 font-medium"
                        >
                          Editar
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleExcluir(tutor)}
                          className="text-red-600 hover:text-red-800 font-medium cursor-pointer"
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
