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
} from '../../../shared/utils/calculos';
import { useAuth } from '../../auth/AuthContext';
import {
  TreinamentoDetalhado,
  treinamentoService,
} from '../treinamentoService';

export function TreinamentoDetailPage() {
  const { id } = useParams();
  const { tenantId, versaoDados } = useAuth();
  const [detalhe, setDetalhe] = useState<TreinamentoDetalhado | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!tenantId || !id) return;
    setCarregando(true);
    treinamentoService
      .buscarDetalhes(tenantId, id)
      .then(setDetalhe)
      .finally(() => setCarregando(false));
  }, [tenantId, id, versaoDados]);

  if (carregando) {
    return <LoadingState texto="Carregando detalhes da sessão..." />;
  }

  if (!detalhe) {
    return (
      <EmptyState
        title="Sessão não encontrada"
        description="Esta sessão de treinamento não existe ou pertence a outra organização."
        action={
          <Link
            to="/treinamentos"
            className="inline-block px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold"
          >
            Voltar para treinamentos
          </Link>
        }
      />
    );
  }

  const {
    treinamento,
    cao,
    responsavel,
    itens,
    totalTentativas,
    totalAcertos,
    aproveitamentoGeral,
  } = detalhe;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Sessão de ${formatarDataBR(treinamento.data)}`}
        subtitle={
          cao
            ? `${cao.nome} (${cao.raca}) • Conduzida por ${responsavel?.nome ?? '—'}`
            : `Conduzida por ${responsavel?.nome ?? '—'}`
        }
        actions={
          <>
            {cao && (
              <Link
                to={`/caes/${cao.id}`}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
              >
                Ver ficha de {cao.nome}
              </Link>
            )}
            <Link
              to="/treinamentos"
              className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-sm"
            >
              Voltar
            </Link>
          </>
        }
      />

      {/* Resumo da sessão */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Duração</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {treinamento.duracaoMinutos} min
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">
            Exercícios registrados
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{itens.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">
            Acertos / Tentativas
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {totalAcertos}/{totalTentativas}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">
            Aproveitamento geral
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {formatarAproveitamento(aproveitamentoGeral)}
          </div>
        </div>
      </div>

      {/* Observações gerais */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
          Observações da sessão
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          {treinamento.observacoes || 'Sem observações registradas para esta sessão.'}
        </p>
      </div>

      {/* Itens executados */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Exercícios executados ({itens.length})
          </h2>
        </div>

        <div className="divide-y divide-slate-200">
          {itens.map(({ item, exercicioNome, categoriaNome, aproveitamento }) => (
            <div key={item.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-medium text-slate-500 uppercase">
                    {categoriaNome}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{exercicioNome}</h3>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="info">Aceitação: {item.aceitacao}</Badge>
                  <Badge
                    variant={
                      aproveitamento === null
                        ? 'neutral'
                        : aproveitamento >= 80
                          ? 'success'
                          : aproveitamento >= 60
                            ? 'warning'
                            : 'danger'
                    }
                  >
                    {item.acertos}/{item.tentativas} (
                    {formatarAproveitamento(aproveitamento)})
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 rounded-lg p-3 border border-slate-100">
                <div>
                  <span className="text-slate-500">Dificuldade: </span>
                  <strong className="text-slate-800">{item.dificuldade}/5</strong>
                </div>
                <div>
                  <span className="text-slate-500">Concentração: </span>
                  <strong className="text-slate-800">{item.concentracao}/5</strong>
                </div>
                <div>
                  <span className="text-slate-500">Reforço: </span>
                  <strong className="text-slate-800">{item.reforco || '—'}</strong>
                </div>
              </div>

              {item.observacoes && (
                <p className="text-sm text-slate-600">{item.observacoes}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
