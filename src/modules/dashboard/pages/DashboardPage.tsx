import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import {
  formatarAproveitamento,
  formatarHoras,
  obterDataISO,
  subtrairDiasISO,
} from '../../../shared/utils/calculos';
import { useAuth } from '../../auth/AuthContext';
import { DadosDashboard, dashboardService } from '../dashboardService';

export function DashboardPage() {
  const { tenantId, versaoDados } = useAuth();

  const [caoId, setCaoId] = useState('');
  const [exercicioId, setExercicioId] = useState('');
  const [dataInicio, setDataInicio] = useState(() => subtrairDiasISO(30));
  const [dataFim, setDataFim] = useState(() => obterDataISO());

  const [dados, setDados] = useState<DadosDashboard | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!tenantId) return;
    let ativo = true;
    setCarregando(true);

    dashboardService
      .carregarIndicadores(tenantId, {
        caoId,
        exercicioId,
        dataInicio,
        dataFim,
      })
      .then((res) => {
        if (ativo) setDados(res);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [tenantId, caoId, exercicioId, dataInicio, dataFim, versaoDados]);

  function aplicarPeriodo(dias: number) {
    setDataInicio(subtrairDiasISO(dias));
    setDataFim(obterDataISO());
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard de Desempenho"
        subtitle="Acompanhamento de evolução, consistência e volume de treinamentos."
        actions={
          <Link
            to="/treinamentos/novo"
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition"
          >
            + Nova sessão de treino
          </Link>
        }
      />

      {/* Filtros */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Cão
            </label>
            <select
              value={caoId}
              onChange={(e) => setCaoId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">Todos os cães</option>
              {(dados?.caes ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} ({c.raca})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Exercício
            </label>
            <select
              value={exercicioId}
              onChange={(e) => setExercicioId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">Todos os exercícios</option>
              {(dados?.exercicios ?? []).map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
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
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500">Atalhos de período:</span>
            <button
              type="button"
              onClick={() => aplicarPeriodo(7)}
              className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              Últimos 7 dias
            </button>
            <button
              type="button"
              onClick={() => aplicarPeriodo(30)}
              className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              Últimos 30 dias
            </button>
            <button
              type="button"
              onClick={() => aplicarPeriodo(90)}
              className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              Últimos 90 dias
            </button>
          </div>

          {(caoId || exercicioId) && (
            <button
              type="button"
              onClick={() => {
                setCaoId('');
                setExercicioId('');
              }}
              className="text-amber-700 hover:text-amber-900 font-medium cursor-pointer"
            >
              Limpar filtros de cão/exercício
            </button>
          )}
        </div>
      </div>

      {carregando || !dados ? (
        <LoadingState texto="Calculando indicadores..." />
      ) : (
        <>
          {/* 4 Cards de KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Sessões realizadas
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {dados.sessoesRealizadas}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                No período selecionado
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Exercícios registrados
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {dados.exerciciosRegistrados}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {dados.totalTentativas} tentativas no total
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Taxa de acertos
              </div>
              <div className="mt-2 text-3xl font-bold text-emerald-700">
                {formatarAproveitamento(dados.taxaAcertos)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {dados.totalTentativas > 0
                  ? `${dados.totalAcertos} de ${dados.totalTentativas} acertos`
                  : 'Sem tentativas registradas'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Horas de treinamento
              </div>
              <div className="mt-2 text-3xl font-bold text-slate-900">
                {formatarHoras(dados.totalMinutos)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {dados.totalMinutos} minutos acumulados
              </div>
            </div>
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Evolução semanal */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-900">
                Evolução semanal do aproveitamento
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Percentual de acertos consolidado por semana
              </p>

              {dados.evolucaoSemanal.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                  Sem dados suficientes para exibir o gráfico no período selecionado.
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={dados.evolucaoSemanal}
                      margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="semanaLabel" tick={{ fontSize: 12 }} />
                      <YAxis
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip
                        formatter={(value: number) => [`${value}%`, 'Aproveitamento']}
                        labelFormatter={(label) => `Semana: ${label}`}
                      />
                      <Line
                        type="monotone"
                        dataKey="aproveitamento"
                        stroke="#0f172a"
                        strokeWidth={3}
                        dot={{ r: 5, fill: '#f59e0b', strokeWidth: 2, stroke: '#0f172a' }}
                        activeDot={{ r: 7 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Aproveitamento por exercício */}
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-900">
                Aproveitamento por exercício
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Comparativo percentual de acertos por atividade
              </p>

              {dados.aproveitamentoPorExercicio.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                  Sem dados suficientes para exibir o gráfico no período selecionado.
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dados.aproveitamentoPorExercicio}
                      margin={{ top: 10, right: 16, left: -12, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="exercicioNome"
                        tick={{ fontSize: 11 }}
                        interval={0}
                        angle={-18}
                        textAnchor="end"
                        height={55}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip
                        formatter={(value: number) => [`${value}%`, 'Aproveitamento']}
                      />
                      <Bar
                        dataKey="aproveitamento"
                        fill="#f59e0b"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Destaques + Nota metodológica */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5">
              <div className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
                Melhor desempenho
              </div>
              {dados.melhorDesempenho ? (
                <div className="mt-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {dados.melhorDesempenho.exercicioNome}
                    </h3>
                    <span className="text-2xl font-black text-emerald-700">
                      {formatarAproveitamento(dados.melhorDesempenho.aproveitamento)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Categoria: <strong>{dados.melhorDesempenho.categoriaNome}</strong> •{' '}
                    {dados.melhorDesempenho.acertos}/{dados.melhorDesempenho.tentativas}{' '}
                    acertos em {dados.melhorDesempenho.registros}{' '}
                    {dados.melhorDesempenho.registros === 1 ? 'registro' : 'registros'} •
                    Concentração média: {dados.melhorDesempenho.concentracaoMedia}/5
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-600">Sem dados no período.</p>
              )}
            </div>

            <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-5">
              <div className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                Ponto de atenção
              </div>
              {dados.pontoDeAtencao ? (
                <div className="mt-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {dados.pontoDeAtencao.exercicioNome}
                    </h3>
                    <span className="text-2xl font-black text-amber-800">
                      {formatarAproveitamento(dados.pontoDeAtencao.aproveitamento)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">
                    Categoria: <strong>{dados.pontoDeAtencao.categoriaNome}</strong> •{' '}
                    {dados.pontoDeAtencao.acertos}/{dados.pontoDeAtencao.tentativas}{' '}
                    acertos em {dados.pontoDeAtencao.registros}{' '}
                    {dados.pontoDeAtencao.registros === 1 ? 'registro' : 'registros'} •
                    Concentração média: {dados.pontoDeAtencao.concentracaoMedia}/5
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-600">Sem dados no período.</p>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 text-xs text-slate-600">
            <strong>Nota sobre os indicadores:</strong> os gráficos e destaques acima
            evidenciam <em>padrões estatísticos</em> observados nos registros, e não
            causas isoladas. A avaliação técnica deve sempre considerar contexto do
            ambiente, distrações, estado físico do cão e critérios do treinador.
          </div>
        </>
      )}
    </div>
  );
}
