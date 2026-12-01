import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertMessage,
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import { Categoria } from '../../../shared/types';
import { useAuth } from '../../auth/AuthContext';
import { exercicioService } from '../exercicioService';

export function ExercicioFormPage() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navigate = useNavigate();
  const { tenantId } = useAuth();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [categoriaId, setCategoriaId] = useState('');
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [ativo, setAtivo] = useState(true);

  useEffect(() => {
    if (!tenantId) return;
    setCarregando(true);
    Promise.all([
      exercicioService.listarCategorias(tenantId),
      id ? exercicioService.buscarExercicioPorId(tenantId, id) : Promise.resolve(null),
    ])
      .then(([cats, ex]) => {
        setCategorias(cats);
        if (id && !ex) {
          setErro('Exercício não encontrado nesta organização.');
          return;
        }
        if (ex) {
          setCategoriaId(ex.categoriaId);
          setNome(ex.nome);
          setDescricao(ex.descricao);
          setAtivo(ex.ativo);
        } else if (cats.length > 0) {
          setCategoriaId(cats[0].id);
        }
      })
      .finally(() => setCarregando(false));
  }, [tenantId, id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!tenantId) return;
    setErro(null);

    if (!categoriaId) {
      setErro('Selecione uma categoria.');
      return;
    }
    if (!nome.trim()) {
      setErro('O nome do exercício é obrigatório.');
      return;
    }

    const payload = {
      categoriaId,
      nome: nome.trim(),
      descricao: descricao.trim(),
      ativo,
    };

    setSalvando(true);
    try {
      if (editando && id) {
        await exercicioService.atualizarExercicio(tenantId, id, payload);
      } else {
        await exercicioService.criarExercicio(tenantId, payload);
      }
      navigate('/exercicios');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar exercício.');
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return <LoadingState texto="Carregando formulário..." />;
  }

  return (
    <div>
      <PageHeader
        title={editando ? 'Editar exercício' : 'Novo exercício'}
        subtitle="Configure o exercício no catálogo da organização."
        actions={
          <Link
            to="/exercicios"
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
          >
            Voltar para catálogo
          </Link>
        }
      />

      {erro && (
        <div className="mb-4">
          <AlertMessage type="error" message={erro} onClose={() => setErro(null)} />
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-2xl"
      >
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Categoria *
          </label>
          <select
            required
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="">Selecione uma categoria</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Nome do exercício *
          </label>
          <input
            type="text"
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex.: Busca de objetos"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Descrição
          </label>
          <textarea
            rows={3}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Critérios de execução e objetivo do exercício..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={ativo}
            onChange={(e) => setAtivo(e.target.checked)}
            className="rounded border-slate-300"
          />
          Exercício ativo (disponível para novas sessões)
        </label>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <Link
            to="/exercicios"
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={salvando}
            className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {salvando
              ? 'Salvando...'
              : editando
                ? 'Salvar alterações'
                : 'Cadastrar exercício'}
          </button>
        </div>
      </form>
    </div>
  );
}
