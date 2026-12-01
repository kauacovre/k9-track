import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertMessage,
  Badge,
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import {
  Cao,
  Categoria,
  Escala1a5,
  Exercicio,
  NivelAceitacao,
  Usuario,
} from '../../../shared/types';
import {
  calcularAproveitamento,
  formatarAproveitamento,
  obterDataISO,
  somarAproveitamentoItens,
} from '../../../shared/utils/calculos';
import { useAuth } from '../../auth/AuthContext';
import { treinamentoService } from '../treinamentoService';

interface ItemForm {
  localId: string;
  exercicioId: string;
  tentativas: number;
  acertos: number;
  aceitacao: NivelAceitacao;
  dificuldade: Escala1a5;
  concentracao: Escala1a5;
  reforco: string;
  observacoes: string;
}

const NIVEIS_ACEITACAO: NivelAceitacao[] = ['Excelente', 'Boa', 'Regular', 'Ruim'];
const ESCALA_1_A_5: Escala1a5[] = [1, 2, 3, 4, 5];

function criarItemVazio(exercicioIdPadrao: string): ItemForm {
  return {
    localId: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    exercicioId: exercicioIdPadrao,
    tentativas: 5,
    acertos: 4,
    aceitacao: 'Boa',
    dificuldade: 3,
    concentracao: 4,
    reforco: 'Petisco',
    observacoes: '',
  };
}

export function TreinamentoFormPage() {
  const { tenantId, usuario, versaoDados } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [caesAtivos, setCaesAtivos] = useState<Cao[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [exerciciosAtivos, setExerciciosAtivos] = useState<Exercicio[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [caoId, setCaoId] = useState('');
  const [usuarioId, setUsuarioId] = useState(usuario?.id ?? '');
  const [data, setData] = useState(obterDataISO());
  const [duracaoMinutos, setDuracaoMinutos] = useState(45);
  const [observacoes, setObservacoes] = useState('');
  const [itens, setItens] = useState<ItemForm[]>([]);

  useEffect(() => {
    if (!tenantId) return;
    setCarregando(true);
    treinamentoService
      .carregarDadosFormulario(tenantId)
      .then((dados) => {
        setCaesAtivos(dados.caesAtivos);
        setUsuarios(dados.usuarios);
        setCategorias(dados.categorias);
        setExerciciosAtivos(dados.exerciciosAtivos);

        const caoQuery = searchParams.get('caoId');
        if (caoQuery && dados.caesAtivos.some((c) => c.id === caoQuery)) {
          setCaoId(caoQuery);
        } else if (dados.caesAtivos.length > 0) {
          setCaoId(dados.caesAtivos[0].id);
        }

        if (usuario) {
          setUsuarioId(usuario.id);
        } else if (dados.usuarios.length > 0) {
          setUsuarioId(dados.usuarios[0].id);
        }

        if (dados.exerciciosAtivos.length > 0) {
          setItens([criarItemVazio(dados.exerciciosAtivos[0].id)]);
        }
      })
      .finally(() => setCarregando(false));
  }, [tenantId, usuario, versaoDados]);

  const exerciciosPorCategoria = useMemo(() => {
    return categorias
      .map((cat) => ({
        categoria: cat,
        exercicios: exerciciosAtivos.filter((e) => e.categoriaId === cat.id),
      }))
      .filter((grupo) => grupo.exercicios.length > 0);
  }, [categorias, exerciciosAtivos]);

  const resumoAoVivo = useMemo(() => somarAproveitamentoItens(itens), [itens]);

  function adicionarExercicio() {
    const usadoIds = new Set(itens.map((i) => i.exercicioId));
    const proximo =
      exerciciosAtivos.find((e) => !usadoIds.has(e.id)) ?? exerciciosAtivos[0];
    if (!proximo) return;
    setItens((prev) => [...prev, criarItemVazio(proximo.id)]);
  }

  function removerItem(localId: string) {
    setItens((prev) => prev.filter((item) => item.localId !== localId));
  }

  function atualizarItem<K extends keyof ItemForm>(
    localId: string,
    campo: K,
    valor: ItemForm[K]
  ) {
    setItens((prev) =>
      prev.map((item) =>
        item.localId === localId ? { ...item, [campo]: valor } : item
      )
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!tenantId) return;
    setErro(null);

    if (!caoId) {
      setErro('Selecione um cão para a sessão.');
      return;
    }
    if (!usuarioId) {
      setErro('Selecione o treinador responsável.');
      return;
    }
    if (!data) {
      setErro('Informe a data da sessão.');
      return;
    }
    if (Number.isNaN(duracaoMinutos) || duracaoMinutos < 0) {
      setErro('A duração em minutos não pode ser negativa.');
      return;
    }
    if (itens.length === 0) {
      setErro('Adicione pelo menos um exercício à sessão.');
      return;
    }

    for (const [idx, item] of itens.entries()) {
      if (!item.exercicioId) {
        setErro(`Selecione o exercício no item #${idx + 1}.`);
        return;
      }
      if (Number.isNaN(item.tentativas) || item.tentativas < 0) {
        setErro(`Informe um número válido de tentativas no item #${idx + 1}.`);
        return;
      }
      if (
        Number.isNaN(item.acertos) ||
        item.acertos < 0 ||
        item.acertos > item.tentativas
      ) {
        setErro(
          `No item #${idx + 1}, os acertos devem estar entre 0 e o número de tentativas (${item.tentativas}).`
        );
        return;
      }
    }

    setSalvando(true);
    try {
      const criado = await treinamentoService.criar(tenantId, {
        caoId,
        usuarioId,
        data,
        duracaoMinutos,
        observacoes,
        itens: itens.map(({ localId: _omit, ...resto }) => resto),
      });
      navigate(`/treinamentos/${criado.treinamento.id}`);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar sessão.');
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return <LoadingState texto="Preparando formulário de nova sessão..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nova sessão de treinamento"
        subtitle="Selecione o cão, adicione os exercícios aplicados e acompanhe o aproveitamento ao vivo."
        actions={
          <Link
            to="/treinamentos"
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
          >
            Voltar para treinamentos
          </Link>
        }
      />

      {erro && (
        <AlertMessage type="error" message={erro} onClose={() => setErro(null)} />
      )}

      {caesAtivos.length === 0 ? (
        <AlertMessage
          type="warning"
          message="Não há cães ATIVOS cadastrados nesta organização. Cadastre ou reative um cão antes de registrar uma sessão."
        />
      ) : exerciciosAtivos.length === 0 ? (
        <AlertMessage
          type="warning"
          message="Não há exercícios ATIVOS no catálogo. Cadastre ou reative ao menos um exercício antes de registrar uma sessão."
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Painel de cálculo ao vivo */}
          <div className="bg-slate-900 text-white rounded-xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-slate-400 uppercase">Exercícios</div>
              <div className="mt-1 text-2xl font-bold">{itens.length}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase">Total de tentativas</div>
              <div className="mt-1 text-2xl font-bold">{resumoAoVivo.tentativas}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase">Total de acertos</div>
              <div className="mt-1 text-2xl font-bold text-emerald-400">
                {resumoAoVivo.acertos}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase">
                Aproveitamento ao vivo
              </div>
              <div className="mt-1 text-2xl font-bold text-amber-400">
                {formatarAproveitamento(resumoAoVivo.aproveitamento)}
              </div>
            </div>
          </div>

          {/* Dados gerais da sessão */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">1. Dados da sessão</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Cão *
                </label>
                <select
                  required
                  value={caoId}
                  onChange={(e) => setCaoId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {caesAtivos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome} — {c.raca}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Data *
                </label>
                <input
                  type="date"
                  required
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Duração (minutos) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={duracaoMinutos}
                  onChange={(e) => setDuracaoMinutos(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Responsável *
                </label>
                <select
                  required
                  value={usuarioId}
                  onChange={(e) => setUsuarioId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {usuarios.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Observações gerais da sessão
              </label>
              <textarea
                rows={2}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Ex.: Boa resposta à obediência, dificuldade de concentração na busca..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Itens de exercício */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                2. Exercícios realizados ({itens.length})
              </h2>
              <button
                type="button"
                onClick={adicionarExercicio}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition cursor-pointer"
              >
                + Adicionar exercício
              </button>
            </div>

            {itens.map((item, idx) => {
              const invalidoAcertos =
                item.acertos < 0 || item.acertos > item.tentativas;
              const aproveitamentoItem = invalidoAcertos
                ? null
                : calcularAproveitamento(item.acertos, item.tentativas);

              return (
                <div
                  key={item.localId}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="h-6 w-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-slate-800 text-sm">
                        Exercício #{idx + 1}
                      </span>
                      <Badge
                        variant={
                          invalidoAcertos
                            ? 'danger'
                            : aproveitamentoItem === null
                              ? 'neutral'
                              : aproveitamentoItem >= 80
                                ? 'success'
                                : aproveitamentoItem >= 60
                                  ? 'warning'
                                  : 'danger'
                        }
                      >
                        {invalidoAcertos
                          ? 'Acertos > Tentativas'
                          : formatarAproveitamento(aproveitamentoItem)}
                      </Badge>
                    </div>

                    {itens.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removerItem(item.localId)}
                        className="text-xs font-medium text-red-600 hover:text-red-800 cursor-pointer"
                      >
                        Remover exercício
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Exercício *
                      </label>
                      <select
                        required
                        value={item.exercicioId}
                        onChange={(e) =>
                          atualizarItem(item.localId, 'exercicioId', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        {exerciciosPorCategoria.map((grupo) => (
                          <optgroup key={grupo.categoria.id} label={grupo.categoria.nome}>
                            {grupo.exercicios.map((ex) => (
                              <option key={ex.id} value={ex.id}>
                                {ex.nome}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Tentativas *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={item.tentativas}
                        onChange={(e) =>
                          atualizarItem(
                            item.localId,
                            'tentativas',
                            Math.max(0, Number(e.target.value))
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Acertos *
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={item.tentativas}
                        required
                        value={item.acertos}
                        onChange={(e) =>
                          atualizarItem(item.localId, 'acertos', Number(e.target.value))
                        }
                        className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                          invalidoAcertos
                            ? 'border-red-400 focus:ring-red-500 bg-red-50'
                            : 'border-slate-300 focus:ring-amber-500'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Aceitação
                      </label>
                      <select
                        value={item.aceitacao}
                        onChange={(e) =>
                          atualizarItem(
                            item.localId,
                            'aceitacao',
                            e.target.value as NivelAceitacao
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        {NIVEIS_ACEITACAO.map((nivel) => (
                          <option key={nivel} value={nivel}>
                            {nivel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Reforço utilizado
                      </label>
                      <input
                        type="text"
                        value={item.reforco}
                        onChange={(e) =>
                          atualizarItem(item.localId, 'reforco', e.target.value)
                        }
                        placeholder="Petisco, bola..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Dificuldade (1 a 5)
                      </label>
                      <select
                        value={item.dificuldade}
                        onChange={(e) =>
                          atualizarItem(
                            item.localId,
                            'dificuldade',
                            Number(e.target.value) as Escala1a5
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        {ESCALA_1_A_5.map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? '(Muito fácil)' : n === 5 ? '(Muito difícil)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Concentração (1 a 5)
                      </label>
                      <select
                        value={item.concentracao}
                        onChange={(e) =>
                          atualizarItem(
                            item.localId,
                            'concentracao',
                            Number(e.target.value) as Escala1a5
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        {ESCALA_1_A_5.map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? '(Muito baixa)' : n === 5 ? '(Excelente)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Observação do exercício
                      </label>
                      <input
                        type="text"
                        value={item.observacoes}
                        onChange={(e) =>
                          atualizarItem(item.localId, 'observacoes', e.target.value)
                        }
                        placeholder="Detalhes sobre execução, distrações ou resposta..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  {invalidoAcertos && (
                    <p className="text-xs text-red-600 font-medium">
                      O número de acertos deve estar entre 0 e {item.tentativas}.
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Rodapé de ação */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
            <button
              type="button"
              onClick={adicionarExercicio}
              className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
            >
              + Adicionar outro exercício
            </button>

            <div className="flex items-center gap-3">
              <Link
                to="/treinamentos"
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={salvando}
                className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
              >
                {salvando ? 'Salvando sessão...' : 'Salvar sessão de treinamento'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
