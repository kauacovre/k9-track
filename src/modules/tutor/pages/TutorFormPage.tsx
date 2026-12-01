import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertMessage,
  LoadingState,
  PageHeader,
} from '../../../shared/components/UiComponents';
import { useAuth } from '../../auth/AuthContext';
import { tutorService } from '../tutorService';

export function TutorFormPage() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navigate = useNavigate();
  const { tenantId } = useAuth();

  const [carregando, setCarregando] = useState(editando);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [documento, setDocumento] = useState('');
  const [observacoes, setObservacoes] = useState('');

  useEffect(() => {
    if (!tenantId || !id) return;
    setCarregando(true);
    tutorService
      .buscarPorId(tenantId, id)
      .then((tutor) => {
        if (!tutor) {
          setErro('Tutor não encontrado nesta organização.');
          return;
        }
        setNome(tutor.nome);
        setTelefone(tutor.telefone);
        setEmail(tutor.email);
        setDocumento(tutor.documento);
        setObservacoes(tutor.observacoes);
      })
      .finally(() => setCarregando(false));
  }, [tenantId, id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!tenantId) return;
    setErro(null);

    if (!nome.trim()) {
      setErro('O nome do tutor é obrigatório.');
      return;
    }

    const payload = {
      nome: nome.trim(),
      telefone: telefone.trim(),
      email: email.trim(),
      documento: documento.trim(),
      observacoes: observacoes.trim(),
    };

    setSalvando(true);
    try {
      if (editando && id) {
        await tutorService.atualizar(tenantId, id, payload);
      } else {
        await tutorService.criar(tenantId, payload);
      }
      navigate('/tutores');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar tutor.');
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return <LoadingState texto="Carregando dados do tutor..." />;
  }

  return (
    <div>
      <PageHeader
        title={editando ? 'Editar tutor' : 'Novo tutor'}
        subtitle="Informe os dados de contato e identificação do tutor."
        actions={
          <Link
            to="/tutores"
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
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-2xl"
      >
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Nome *
          </label>
          <input
            type="text"
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex.: Mariana Costa"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Telefone
            </label>
            <input
              type="text"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              placeholder="(11) 99999-9999"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contato@exemplo.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Documento (CPF / CNPJ / Matrícula)
          </label>
          <input
            type="text"
            value={documento}
            onChange={(e) => setDocumento(e.target.value)}
            placeholder="000.000.000-00"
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
            placeholder="Informações complementares..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <Link
            to="/tutores"
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={salvando}
            className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar tutor'}
          </button>
        </div>
      </form>
    </div>
  );
}
