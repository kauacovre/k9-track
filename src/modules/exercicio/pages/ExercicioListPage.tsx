import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertMessage,
  Badge,
  EmptyState,
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import { Categoria, Exercicio } from '../../../shared/types';
import { useAuth } from '../../auth/AuthContext';
import { exercicioService } from '../exercicioService';

export function ExercicioListPage() {
  const { tenantId, versaoDados } = useAuth();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [exercicios, setExercicios] = useState<Exercicio[]>([]);
  const [busca, setBusca] = useState('');
  const [mostrarInativos, setMostrarInativos] = useState(true);
  const [carregando, setCarregando] = useState(true);

  const [novaCategoria, setNovaCategoria] = useState('');
  const [editandoCatId, setEditandoCatId] = useState<string | null>(null);
  const [editandoCatNome, setEditandoCatNome] = useState('');
  const [salvandoCat, setSalvandoCat] = useState(false);

  const [mensagem, setMensagem] = useState<{
    tipo: 'success' | 'warning' | 'error';
    texto: string;
  } | null>(null);

  async function carregar() {
    if (!tenantId) return;
    setCarregando(true);
    try {
      const [cats, exs] = await Promise.all([
        exercicioService.listarCategorias(tenantId),
        exercicioService.listarExercicios(tenantId),
      ]);
      setCategorias(cats);
      setExercicios(exs);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [tenantId, versaoDados]);

  const grupos = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return categorias.map((cat) => {
      const itens = exercicios.filter((ex) => {
        if (ex.categoriaId !== cat.id) return false;
        if (!mostrarInativos && !ex.ativo) return false;
        if (!termo) return true;
        return (
          ex.nome.toLowerCase().includes(termo) ||
          ex.descricao.toLowerCase().includes(termo) ||
          cat.nome.toLowerCase().includes(termo)
        );
      });
      const totalNaCategoria = exercicios.filter((e) => e.categoriaId === cat.id).length;
      return { categoria: cat, exercicios: itens, totalNaCategoria };
    });
  }, [categorias, exercicios, busca, mostrarInativos]);

  async function handleCriarCategoria(e: FormEvent) {
    e.preventDefault();
    if (!tenantId || !novaCategoria.trim()) return;
    setSalvandoCat(true);
    setMensagem(null);
    try {
      await exercicioService.criarCategoria(tenantId, novaCategoria);
      setNovaCategoria('');
      setMensagem({ tipo: 'success', texto: 'Categoria criada com sucesso.' });
      await carregar();
    } catch (err) {
      setMensagem({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'Erro ao criar categoria.',
      });
    } finally {
      setSalvandoCat(false);
    }
  }

  async function handleSalvarEdicaoCategoria(catId: string) {
    if (!tenantId || !editandoCatNome.trim()) return;
    setSalvandoCat(true);
    try {
      await exercicioService.atualizarCategoria(tenantId, catId, editandoCatNome);
      setEditandoCatId(null);
      setEditandoCatNome('');
      setMensagem({ tipo: 'success', texto: 'Categoria atualizada.' });
      await carregar();
    } catch (err) {
      setMensagem({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'Erro ao atualizar categoria.',
      });
    } finally {
      setSalvandoCat(false);
    }
  }

  async function handleExcluirCategoria(cat: Categoria) {
    if (!tenantId) return;
    const confirmou = window.confirm(`Excluir a categoria "${cat.nome}"?`);
    if (!confirmou) return;
    try {
      await exercicioService.excluirCategoria(tenantId, cat.id);
      setMensagem({ tipo: 'success', texto: 'Categoria excluída com sucesso.' });
      await carregar();
    } catch (err) {
      setMensagem({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'Erro ao excluir categoria.',
      });
    }
  }

  async function handleRemoverOuInativarExercicio(ex: Exercicio) {
    if (!tenantId) return;
    const confirmou = window.confirm(
      `Remover/inativar o exercício "${ex.nome}"? Se já foi usado em treinamentos, será apenas inativado para preservar o histórico.`
    );
    if (!confirmou) return;

    try {
      const res = await exercicioService.removerOuInativarExercicio(tenantId, ex.id);
      setMensagem({
        tipo: res.acao === 'INATIVADO' ? 'warning' : 'success',
        texto: res.mensagem,
      });
      await carregar();
    } catch (err) {
      setMensagem({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'Erro ao atualizar exercício.',
      });
    }
  }

  async function handleReativarExercicio(ex: Exercicio) {
    if (!tenantId) return;
    try {
      await exercicioService.atualizarExercicio(tenantId, ex.id, {
        categoriaId: ex.categoriaId,
        nome: ex.nome,
        descricao: ex.descricao,
        ativo: true,
      });
      setMensagem({ tipo: 'success', texto: `Exercício "${ex.nome}" reativado.` });
      await carregar();
    } catch (err) {
      setMensagem({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'Erro ao reativar exercício.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exercícios e Categorias"
        subtitle="Catálogo técnico organizado por categoria para registro nas sessões de treino."
        actions={
          <Link
            to="/exercicios/novo"
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
          >
            + Novo exercício
          </Link>
        }
      />

      {mensagem && (
        <AlertMessage
          type={mensagem.tipo}
          message={mensagem.texto}
          onClose={() => setMensagem(null)}
        />
      )}

      {/* Barra de criação rápida de categoria + filtros */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleCriarCategoria}
          className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={novaCategoria}
            onChange={(e) => setNovaCategoria(e.target.value)}
            placeholder="Nova categoria (ex.: Socialização)..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="submit"
            disabled={salvandoCat || !novaCategoria.trim()}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
          >
            + Categoria
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar exercício ou categoria..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={mostrarInativos}
              onChange={(e) => setMostrarInativos(e.target.checked)}
              className="rounded border-slate-300"
            />
            Mostrar inativos
          </label>
        </div>
      </div>

      {carregando ? (
        <LoadingState texto="Carregando catálogo..." />
      ) : categorias.length === 0 ? (
        <EmptyState
          title="Nenhuma categoria cadastrada"
          description="Crie sua primeira categoria acima para organizar os exercícios de treinamento."
        />
      ) : (
        <div className="space-y-4">
          {grupos.map(({ categoria, exercicios: itens, totalNaCategoria }) => {
            if (busca.trim() && itens.length === 0) return null;

            return (
              <div
                key={categoria.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  {editandoCatId === categoria.id ? (
                    <div className="flex items-center gap-2 flex-1 max-w-md">
                      <input
                        type="text"
                        value={editandoCatNome}
                        onChange={(e) => setEditandoCatNome(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1 text-sm bg-white"
                      />
                      <button
                        type="button"
                        disabled={salvandoCat}
                        onClick={() => handleSalvarEdicaoCategoria(categoria.id)}
                        className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditandoCatId(null);
                          setEditandoCatNome('');
                        }}
                        className="px-2 py-1 text-xs text-slate-600 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-bold text-slate-900">
                        {categoria.nome}
                      </h2>
                      <Badge variant="neutral">
                        {itens.length} {itens.length === 1 ? 'exercício' : 'exercícios'}
                      </Badge>
                    </div>
                  )}

                  {editandoCatId !== categoria.id && (
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setEditandoCatId(categoria.id);
                          setEditandoCatNome(categoria.nome);
                        }}
                        className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                      >
                        Renomear
                      </button>
                      {totalNaCategoria === 0 && (
                        <button
                          type="button"
                          onClick={() => handleExcluirCategoria(categoria)}
                          className="text-red-600 hover:text-red-800 font-medium cursor-pointer"
                        >
                          Excluir categoria
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {itens.length === 0 ? (
                  <div className="px-5 py-4 text-sm text-slate-500">
                    Nenhum exercício nesta categoria.
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-200">
                    {itens.map((ex) => (
                      <li
                        key={ex.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900 text-sm">
                              {ex.nome}
                            </span>
                            <Badge variant={ex.ativo ? 'success' : 'neutral'}>
                              {ex.ativo ? 'ATIVO' : 'INATIVO'}
                            </Badge>
                          </div>
                          {ex.descricao && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {ex.descricao}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs whitespace-nowrap">
                          <Link
                            to={`/exercicios/${ex.id}/editar`}
                            className="text-slate-700 hover:text-slate-950 font-medium"
                          >
                            Editar
                          </Link>
                          {ex.ativo ? (
                            <button
                              type="button"
                              onClick={() => handleRemoverOuInativarExercicio(ex)}
                              className="text-red-600 hover:text-red-800 font-medium cursor-pointer"
                            >
                              Inativar/Excluir
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleReativarExercicio(ex)}
                              className="text-emerald-700 hover:text-emerald-900 font-medium cursor-pointer"
                            >
                              Reativar
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
