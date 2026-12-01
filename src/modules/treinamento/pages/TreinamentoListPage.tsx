import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  EmptyState,
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import { Cao } from '../../../shared/types';
import {
  formatarAproveitamento,
  formatarDataBR,
} from '../../../shared/utils/calculos';
import { useAuth } from '../../auth/AuthContext';
import { TreinamentoResumo, treinamentoService } from '../treinamentoService';

export function TreinamentoListPage() {
  const { tenantId, versaoDados } = useAuth();
  const [sessoes, setSessoes] = useState<TreinamentoResumo[]>([]);
  const [caes, setCaes] = useState<Cao[]>([]);
  const [carregando, setCarregando] = useState(true);

  const [filtroCaoId, setFiltroCaoId] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

  useEffect(() => {
    if (!tenantId) return;
    setCarregando(true);
    treinamentoService
      .listarResumos(tenantId)
      .then((res) => {
        setSessoes(res.sessoes);
        setCaes(res.caes);
      })
      .finally(() => setCarregando(false));
  }, [tenantId, versaoDados]);

  const sessoesFiltradas = useMemo(() => {
    return sessoes.filter((s) => {
      if (filtroCaoId && s.treinamento.caoId !== filtroCaoId) return false;
      if (dataInicio && s.treinamento.data < dataInicio) return false;
      if (dataFim && s.treinamento.data > dataFim) return false;
      return true;
    });
  }, [sessoes, filtroCaoId, dataInicio, dataFim]);

  function limparFiltros() {
    setFiltroCaoId('');
    setDataInicio('');
    setDataFim('');
  }

  return (
    <div>
      <PageHeader
        title="Treinamentos"
        subtitle="Histórico de sessões realizadas e acesso ao registro de novas sessões."
        actions={
          <Link
            to="/treinamentos/novo"
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition"
          >
            + Nova sessão de treinamento
          </Link>
        }
      />

      {/* Filtros */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Cão</label>
          <select
            value={filtroCaoId}
            onChange={(e) => setFiltroCaoId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value="">Todos os cães</option>
            {caes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome} ({c.raca})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Data inicial
          </label>
          <input
            type="date"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Data final
          </label>
          <input
            type="date"
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <button
          type="button"
          onClick={limparFiltros}
          className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
        >
          Limpar filtros
        </button>
      </div>

      {carregando ? (
        <LoadingState texto="Carregando sessões de treinamento..." />
      ) : sessoesFiltradas.length === 0 ? (
        <EmptyState
          title="Nenhuma sessão encontrada"
          description="Ajuste os filtros ou registre uma nova sessão de treinamento."
          action={
            <Link
              to="/treinamentos/novo"
              className="inline-block px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold"
            >
              Registrar primeira sessão
            </Link>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Data</th>
                  <th className="px-4 py-3 text-left font-semibold">Cão</th>
                  <th className="px-4 py-3 text-left font-semibold">Responsável</th>
                  <th className="px-4 py-3 text-left font-semibold">Duração</th>
                  <th className="px-4 py-3 text-left font-semibold">Exercícios</th>
                  <th className="px-4 py-3 text-left font-semibold">Acertos / Tent.</th>
                  <th className="px-4 py-3 text-left font-semibold">Aproveitamento</th>
                  <th className="px-4 py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sessoesFiltradas.map((s) => (
                  <tr key={s.treinamento.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {formatarDataBR(s.treinamento.data)}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/caes/${s.treinamento.caoId}`}
                        className="font-semibold text-slate-900 hover:text-amber-700"
                      >
                        {s.caoNome}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.responsavelNome}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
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
                    <td className="px-4 py-3 text-right whitespace-nowrap">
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
        </div>
      )}
    </div>
  );
}
