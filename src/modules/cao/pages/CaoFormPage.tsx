import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertMessage,
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import { mockApi } from '../../../shared/services/mockApi';
import {
  EspecialidadeCao,
  SexoCao,
  StatusAtivo,
  Tutor,
} from '../../../shared/types';
import { useAuth } from '../../auth/AuthContext';
import { caoService } from '../caoService';

const ESPECIALIDADES: EspecialidadeCao[] = [
  'busca e resgate',
  'detecção',
  'patrulhamento',
  'obediência',
];

export function CaoFormPage() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navigate = useNavigate();
  const { tenantId } = useAuth();

  const [tutores, setTutores] = useState<Tutor[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [raca, setRaca] = useState('');
  const [sexo, setSexo] = useState<SexoCao>('Macho');
  const [status, setStatus] = useState<StatusAtivo>('ATIVO');
  const [tutorId, setTutorId] = useState('');
  const [nascimento, setNascimento] = useState('');
  const [peso, setPeso] = useState('');
  const [foto, setFoto] = useState('');
  const [especialidade, setEspecialidade] = useState<EspecialidadeCao | ''>('');
  const [observacoes, setObservacoes] = useState('');

  useEffect(() => {
    if (!tenantId) return;
    let ativo = true;
    setCarregando(true);

    Promise.all([
      mockApi.listarTutores(tenantId),
      id ? caoService.buscarPorId(tenantId, id) : Promise.resolve(null),
    ])
      .then(([listaTutores, cao]) => {
        if (!ativo) return;
        setTutores(listaTutores);

        if (id && !cao) {
          setErro('Cão não encontrado nesta organização.');
          return;
        }
        if (cao) {
          setNome(cao.nome);
          setRaca(cao.raca);
          setSexo(cao.sexo);
          setStatus(cao.status);
          setTutorId(cao.tutorId ?? '');
          setNascimento(cao.nascimento ?? '');
          setPeso(cao.peso !== undefined ? String(cao.peso) : '');
          setFoto(cao.foto ?? '');
          setEspecialidade(cao.especialidade ?? '');
          setObservacoes(cao.observacoes ?? '');
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [tenantId, id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!tenantId) return;
    setErro(null);

    if (!nome.trim() || !raca.trim() || !sexo || !status) {
      setErro('Preencha os campos obrigatórios: nome, raça, sexo e status.');
      return;
    }

    const pesoNumero = peso.trim() ? Number(peso) : undefined;
    if (pesoNumero !== undefined && (Number.isNaN(pesoNumero) || pesoNumero < 0)) {
      setErro('Informe um peso válido e não negativo.');
      return;
    }

    const payload = {
      nome: nome.trim(),
      raca: raca.trim(),
      sexo,
      status,
      tutorId: tutorId || undefined,
      nascimento: nascimento || undefined,
      peso: pesoNumero,
      foto: foto.trim() || undefined,
      especialidade: especialidade || undefined,
      observacoes: observacoes.trim() || undefined,
    };

    setSalvando(true);
    try {
      if (editando && id) {
        await caoService.atualizar(tenantId, id, payload);
        navigate(`/caes/${id}`);
      } else {
        const criado = await caoService.criar(tenantId, payload);
        navigate(`/caes/${criado.id}`);
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar cão.');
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
        title={editando ? 'Editar cão' : 'Novo cão'}
        subtitle="Campos marcados com * são obrigatórios. O tenant é definido automaticamente pela sessão."
        actions={
          <Link
            to="/caes"
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
          >
            Voltar para lista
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
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-3xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nome *
            </label>
            <input
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Bob"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Raça *
            </label>
            <input
              type="text"
              required
              value={raca}
              onChange={(e) => setRaca(e.target.value)}
              placeholder="Ex.: Pastor-alemão"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Sexo *
            </label>
            <select
              required
              value={sexo}
              onChange={(e) => setSexo(e.target.value as SexoCao)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="Macho">Macho</option>
              <option value="Fêmea">Fêmea</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Status *
            </label>
            <select
              required
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusAtivo)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ATIVO">ATIVO</option>
              <option value="INATIVO">INATIVO</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tutor (opcional)
            </label>
            <select
              value={tutorId}
              onChange={(e) => setTutorId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">Sem tutor vinculado</option>
              {tutores.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Especialidade
            </label>
            <select
              value={especialidade}
              onChange={(e) => setEspecialidade(e.target.value as EspecialidadeCao | '')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">Não informada</option>
              {ESPECIALIDADES.map((esp) => (
                <option key={esp} value={esp}>
                  {esp.charAt(0).toUpperCase() + esp.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Data de nascimento
            </label>
            <input
              type="date"
              value={nascimento}
              onChange={(e) => setNascimento(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Peso (kg)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={peso}
              onChange={(e) => setPeso(e.target.value)}
              placeholder="Ex.: 32.5"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            URL da foto (opcional)
          </label>
          <input
            type="url"
            value={foto}
            onChange={(e) => setFoto(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Observações
          </label>
          <textarea
            rows={3}
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            placeholder="Temperamento, motivadores, histórico relevante..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <Link
            to="/caes"
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={salvando}
            className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar cão'}
          </button>
        </div>
      </form>
    </div>
  );
}
