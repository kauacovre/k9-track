import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  EmptyState,
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import {
  formatarAproveitamento,
  formatarDataBR,
  formatarHoras,
} from '../../../shared/utils/calculos';
import { useAuth } from '../../auth/AuthContext';
import { caoService, FichaCao } from '../caoService';

export function CaoDetailPage() {
  const { id } = useParams();
  const { tenantId, versaoDados } = useAuth();
  const [ficha, setFicha] = useState<FichaCao | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!tenantId || !id) return;
    setCarregando(true);
    caoService
      .buscarFichaCompleta(tenantId, id)
      .then(setFicha)
      .finally(() => setCarregando(false));
  }, [tenantId, id, versaoDados]);

  if (carregando) {
    return <LoadingState texto="Carregando ficha do cão..." />;
  }

  if (!ficha) {
    return (
      <EmptyState
        title="Cão não encontrado"
        description="Este registro não existe ou pertence a outra organização."
        action={
          <Link
            to="/caes"
            className="inline-block px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold"
          >
            Voltar para cães
          </Link>
        }
      />
    );
  }

  const { cao, tutor, sessoes, totalSessoes, totalMinutos, aproveitamentoGeral } = ficha;

  return (
    <div className="space-y-6">
      <PageHeader
        title={cao.nome}
        subtitle={`${cao.raca} • ${cao.sexo}`}
        actions={
          <>
            <Link
              to={`/treinamentos/novo?caoId=${cao.id}`}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition"
            >
              + Nova sessão
            </Link>
            <Link
              to={`/caes/${cao.id}/editar`}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
            >
              Editar cão
            </Link>
            <Link
              to="/caes"
              className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-sm"
            >
              Voltar
            </Link>
          </>
        }
      />

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">
            Sessões registradas
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{totalSessoes}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">
            Aproveitamento geral
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {formatarAproveitamento(aproveitamentoGeral)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">
            Tempo total de treino
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {formatarHoras(totalMinutos)}
          </div>
        </div>
      </div>

      {/* Dados cadastrais + Tutor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              {cao.foto ? (
                <img
                  src={cao.foto}
                  alt={cao.nome}
                  className="h-16 w-16 rounded-xl object-cover border border-slate-200"
                />
              ) : (
                <div className="h-16 w-16 rounded-xl bg-slate-900 text-amber-400 font-black text-xl flex items-center justify-center">
                  {cao.nome.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <h2 className="text-lg font-bold text-slate-900">Dados do cão</h2>
                <div className="mt-1">
                  <Badge variant={cao.status === 'ATIVO' ? 'success' : 'neutral'}>
                    {cao.status}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-slate-500">Raça</dt>
              <dd className="font-medium text-slate-900">{cao.raca}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Sexo</dt>
              <dd className="font-medium text-slate-900">{cao.sexo}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Especialidade</dt>
              <dd className="font-medium text-slate-900 capitalize">
                {cao.especialidade ?? 'Não informada'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Nascimento</dt>
              <dd className="font-medium text-slate-900">
                {cao.nascimento ? formatarDataBR(cao.nascimento) : 'Não informado'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Peso</dt>
              <dd className="font-medium text-slate-900">
                {cao.peso !== undefined ? `${cao.peso} kg` : 'Não informado'}
              </dd>
            </div>
          </dl>

          {cao.observacoes && (
            <div className="mt-4 pt-4 border-t border-slate-100 text-sm">
              <div className="text-slate-500 mb-1">Observações</div>
              <p className="text-slate-800">{cao.observacoes}</p>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-lg font-bold text-slate-900">Tutor vinculado</h2>
          {tutor ? (
            <dl className="mt-4 space-y-2.5 text-sm">
              <div>
                <dt className="text-slate-500">Nome</dt>
                <dd className="font-semibold text-slate-900">{tutor.nome}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Telefone</dt>
                <dd className="text-slate-800">{tutor.telefone || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">E-mail</dt>
                <dd className="text-slate-800">{tutor.email || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Documento</dt>
                <dd className="text-slate-800">{tutor.documento || '—'}</dd>
              </div>
              {tutor.observacoes && (
                <div>
                  <dt className="text-slate-500">Observações</dt>
                  <dd className="text-slate-700">{tutor.observacoes}</dd>
                </div>
              )}
              <div className="pt-2">
                <Link
                  to={`/tutores/${tutor.id}/editar`}
                  className="text-xs font-semibold text-sky-700 hover:underline"
                >
                  Editar cadastro do tutor →
                </Link>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-slate-500">
              Nenhum tutor vinculado a este cão (vínculo opcional).
            </p>
          )}
        </div>
      </div>

      {/* Histórico de sessões */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Histórico de sessões ({sessoes.length})
          </h2>
        </div>

        {sessoes.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Nenhuma sessão de treinamento registrada para este cão até o momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Data</th>
                  <th className="px-4 py-3 text-left font-semibold">Responsável</th>
                  <th className="px-4 py-3 text-left font-semibold">Duração</th>
                  <th className="px-4 py-3 text-left font-semibold">Exercícios</th>
                  <th className="px-4 py-3 text-left font-semibold">Acertos / Tent.</th>
                  <th className="px-4 py-3 text-left font-semibold">Aproveitamento</th>
                  <th className="px-4 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sessoes.map((s) => (
                  <tr key={s.treinamento.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {formatarDataBR(s.treinamento.data)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{s.responsavelNome}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {s.treinamento.duracaoMinutos} min
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.qtdExercicios}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {s.acertos}/{s.tentativas}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          s.aproveitamento === null
                            ? 'neutral'
                            : s.aproveitamento >= 80
                              ? 'success'
                              : s.aproveitamento >= 60
                                ? 'warning'
                                : 'danger'
                        }
                      >
                        {formatarAproveitamento(s.aproveitamento)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/treinamentos/${s.treinamento.id}`}
                        className="text-sky-700 hover:text-sky-900 font-medium"
                      >
                        Ver detalhes
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
