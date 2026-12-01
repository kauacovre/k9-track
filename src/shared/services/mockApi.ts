import { createSeedData } from '../data/seed';
import {
  Cao,
  Categoria,
  DatabaseState,
  Exercicio,
  Tenant,
  Treinamento,
  TreinamentoItem,
  Tutor,
  Usuario,
} from '../types';

const DB_STORAGE_KEY = 'k9track_db_v1';
const SESSION_STORAGE_KEY = 'k9track_session_v1';

let memoryDb: DatabaseState | null = null;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function delay(ms = 40): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadDb(): DatabaseState {
  if (memoryDb) return memoryDb;

  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.tenants) && Array.isArray(parsed.usuarios)) {
        memoryDb = parsed;
        return memoryDb;
      }
    }
  } catch {
    // Fallback para seed em caso de erro de leitura no localStorage
  }

  memoryDb = createSeedData();
  saveDb(memoryDb);
  return memoryDb;
}

function saveDb(db: DatabaseState): void {
  memoryDb = db;
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignora caso storage esteja indisponível
  }
}

export interface UsuarioComTenant {
  usuario: Usuario;
  tenant: Tenant;
}

export interface ResultadoExclusao {
  acao: 'EXCLUIDO' | 'INATIVADO';
  mensagem: string;
}

export interface NovoTreinamentoPayload {
  caoId: string;
  usuarioId: string;
  data: string;
  duracaoMinutos: number;
  observacoes: string;
  itens: Array<Omit<TreinamentoItem, 'id' | 'tenantId' | 'treinamentoId'>>;
}

export const mockApi = {
  async restaurarDadosDeExemplo(): Promise<void> {
    await delay(50);
    try {
      localStorage.removeItem(DB_STORAGE_KEY);
    } catch {
      // ignore
    }
    const seed = createSeedData();
    saveDb(seed);
  },

  // =====================================================
  // AUTH / TENANTS / USUÁRIOS
  // =====================================================
  async listarUsuariosParaLogin(): Promise<UsuarioComTenant[]> {
    await delay();
    const db = loadDb();
    return db.usuarios
      .map((usuario) => {
        const tenant = db.tenants.find((t) => t.id === usuario.tenantId);
        return tenant ? { usuario: clone(usuario), tenant: clone(tenant) } : null;
      })
      .filter((x): x is UsuarioComTenant => x !== null);
  },

  async loginPorUsuarioId(usuarioId: string): Promise<UsuarioComTenant> {
    await delay();
    const db = loadDb();
    const usuario = db.usuarios.find((u) => u.id === usuarioId);
    if (!usuario) {
      throw new Error('Usuário não encontrado.');
    }
    const tenant = db.tenants.find((t) => t.id === usuario.tenantId);
    if (!tenant) {
      throw new Error('Organização (tenant) não encontrada.');
    }
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, usuario.id);
    } catch {
      // ignore
    }
    return { usuario: clone(usuario), tenant: clone(tenant) };
  },

  async loginPorEmail(email: string, senha: string): Promise<UsuarioComTenant> {
    await delay();
    if (!email.trim()) {
      throw new Error('Informe o e-mail.');
    }
    if (!senha.trim()) {
      throw new Error('Informe qualquer senha para o login simulado.');
    }
    const db = loadDb();
    const usuario = db.usuarios.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!usuario) {
      throw new Error('E-mail não encontrado entre os usuários de teste.');
    }
    return this.loginPorUsuarioId(usuario.id);
  },

  async obterSessaoAtual(): Promise<UsuarioComTenant | null> {
    await delay(20);
    let usuarioId: string | null = null;
    try {
      usuarioId = localStorage.getItem(SESSION_STORAGE_KEY);
    } catch {
      return null;
    }
    if (!usuarioId) return null;

    const db = loadDb();
    const usuario = db.usuarios.find((u) => u.id === usuarioId);
    if (!usuario) return null;
    const tenant = db.tenants.find((t) => t.id === usuario.tenantId);
    if (!tenant) return null;
    return { usuario: clone(usuario), tenant: clone(tenant) };
  },

  async logout(): Promise<void> {
    await delay(20);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  },

  async listarUsuariosDoTenant(tenantId: string): Promise<Usuario[]> {
    await delay();
    const db = loadDb();
    return clone(db.usuarios.filter((u) => u.tenantId === tenantId));
  },

  // =====================================================
  // TUTORES (isolados por tenantId)
  // =====================================================
  async listarTutores(tenantId: string): Promise<Tutor[]> {
    await delay();
    const db = loadDb();
    return clone(
      db.tutores
        .filter((t) => t.tenantId === tenantId)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    );
  },

  async buscarTutorPorId(tenantId: string, id: string): Promise<Tutor | null> {
    await delay();
    const db = loadDb();
    const tutor = db.tutores.find((t) => t.id === id && t.tenantId === tenantId);
    return tutor ? clone(tutor) : null;
  },

  async criarTutor(
    tenantId: string,
    dados: Omit<Tutor, 'id' | 'tenantId'>
  ): Promise<Tutor> {
    await delay();
    if (!dados.nome.trim()) {
      throw new Error('O nome do tutor é obrigatório.');
    }
    const db = loadDb();
    const novo: Tutor = {
      ...dados,
      nome: dados.nome.trim(),
      id: generateId('tutor'),
      tenantId,
    };
    db.tutores.push(novo);
    saveDb(db);
    return clone(novo);
  },

  async atualizarTutor(
    tenantId: string,
    id: string,
    dados: Omit<Tutor, 'id' | 'tenantId'>
  ): Promise<Tutor> {
    await delay();
    if (!dados.nome.trim()) {
      throw new Error('O nome do tutor é obrigatório.');
    }
    const db = loadDb();
    const index = db.tutores.findIndex((t) => t.id === id && t.tenantId === tenantId);
    if (index === -1) {
      throw new Error('Tutor não encontrado nesta organização.');
    }
    const atualizado: Tutor = {
      ...dados,
      nome: dados.nome.trim(),
      id,
      tenantId,
    };
    db.tutores[index] = atualizado;
    saveDb(db);
    return clone(atualizado);
  },

  async excluirTutor(tenantId: string, id: string): Promise<void> {
    await delay();
    const db = loadDb();
    const existe = db.tutores.some((t) => t.id === id && t.tenantId === tenantId);
    if (!existe) {
      throw new Error('Tutor não encontrado nesta organização.');
    }
    db.tutores = db.tutores.filter((t) => !(t.id === id && t.tenantId === tenantId));
    // Desvincula tutor dos cães do mesmo tenant (tutor é opcional)
    db.caes = db.caes.map((c) =>
      c.tenantId === tenantId && c.tutorId === id ? { ...c, tutorId: undefined } : c
    );
    saveDb(db);
  },

  // =====================================================
  // CÃES (isolados por tenantId)
  // =====================================================
  async listarCaes(tenantId: string): Promise<Cao[]> {
    await delay();
    const db = loadDb();
    return clone(
      db.caes
        .filter((c) => c.tenantId === tenantId)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    );
  },

  async buscarCaoPorId(tenantId: string, id: string): Promise<Cao | null> {
    await delay();
    const db = loadDb();
    const cao = db.caes.find((c) => c.id === id && c.tenantId === tenantId);
    return cao ? clone(cao) : null;
  },

  async criarCao(
    tenantId: string,
    dados: Omit<Cao, 'id' | 'tenantId'>
  ): Promise<Cao> {
    await delay();
    validarDadosCao(dados);
    const db = loadDb();

    if (dados.tutorId) {
      const tutorValido = db.tutores.some(
        (t) => t.id === dados.tutorId && t.tenantId === tenantId
      );
      if (!tutorValido) {
        throw new Error('Tutor selecionado não pertence a esta organização.');
      }
    }

    const novo: Cao = {
      ...dados,
      nome: dados.nome.trim(),
      raca: dados.raca.trim(),
      tutorId: dados.tutorId || undefined,
      id: generateId('cao'),
      tenantId,
    };
    db.caes.push(novo);
    saveDb(db);
    return clone(novo);
  },

  async atualizarCao(
    tenantId: string,
    id: string,
    dados: Omit<Cao, 'id' | 'tenantId'>
  ): Promise<Cao> {
    await delay();
    validarDadosCao(dados);
    const db = loadDb();
    const index = db.caes.findIndex((c) => c.id === id && c.tenantId === tenantId);
    if (index === -1) {
      throw new Error('Cão não encontrado nesta organização.');
    }
    if (dados.tutorId) {
      const tutorValido = db.tutores.some(
        (t) => t.id === dados.tutorId && t.tenantId === tenantId
      );
      if (!tutorValido) {
        throw new Error('Tutor selecionado não pertence a esta organização.');
      }
    }

    const atualizado: Cao = {
      ...dados,
      nome: dados.nome.trim(),
      raca: dados.raca.trim(),
      tutorId: dados.tutorId || undefined,
      id,
      tenantId,
    };
    db.caes[index] = atualizado;
    saveDb(db);
    return clone(atualizado);
  },

  async removerOuInativarCao(tenantId: string, id: string): Promise<ResultadoExclusao> {
    await delay();
    const db = loadDb();
    const index = db.caes.findIndex((c) => c.id === id && c.tenantId === tenantId);
    if (index === -1) {
      throw new Error('Cão não encontrado nesta organização.');
    }

    const possuiTreinos = db.treinamentos.some(
      (t) => t.tenantId === tenantId && t.caoId === id
    );

    if (possuiTreinos) {
      db.caes[index] = { ...db.caes[index], status: 'INATIVO' };
      saveDb(db);
      return {
        acao: 'INATIVADO',
        mensagem:
          'Este cão possui histórico de treinamentos e foi marcado como INATIVO para preservar os registros.',
      };
    }

    db.caes = db.caes.filter((c) => !(c.id === id && c.tenantId === tenantId));
    saveDb(db);
    return {
      acao: 'EXCLUIDO',
      mensagem: 'Cão removido com sucesso (não possuía sessões de treinamento).',
    };
  },

  // =====================================================
  // CATEGORIAS E EXERCÍCIOS (isolados por tenantId)
  // =====================================================
  async listarCategorias(tenantId: string): Promise<Categoria[]> {
    await delay();
    const db = loadDb();
    return clone(
      db.categorias
        .filter((c) => c.tenantId === tenantId)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    );
  },

  async criarCategoria(tenantId: string, nome: string): Promise<Categoria> {
    await delay();
    if (!nome.trim()) {
      throw new Error('O nome da categoria é obrigatório.');
    }
    const db = loadDb();
    const duplicada = db.categorias.some(
      (c) => c.tenantId === tenantId && c.nome.toLowerCase() === nome.trim().toLowerCase()
    );
    if (duplicada) {
      throw new Error('Já existe uma categoria com este nome.');
    }
    const nova: Categoria = {
      id: generateId('cat'),
      tenantId,
      nome: nome.trim(),
    };
    db.categorias.push(nova);
    saveDb(db);
    return clone(nova);
  },

  async atualizarCategoria(
    tenantId: string,
    id: string,
    nome: string
  ): Promise<Categoria> {
    await delay();
    if (!nome.trim()) {
      throw new Error('O nome da categoria é obrigatório.');
    }
    const db = loadDb();
    const index = db.categorias.findIndex((c) => c.id === id && c.tenantId === tenantId);
    if (index === -1) {
      throw new Error('Categoria não encontrada nesta organização.');
    }
    db.categorias[index] = { ...db.categorias[index], nome: nome.trim() };
    saveDb(db);
    return clone(db.categorias[index]);
  },

  async excluirCategoria(tenantId: string, id: string): Promise<void> {
    await delay();
    const db = loadDb();
    const existe = db.categorias.some((c) => c.id === id && c.tenantId === tenantId);
    if (!existe) {
      throw new Error('Categoria não encontrada nesta organização.');
    }
    const possuiExercicios = db.exercicios.some(
      (e) => e.tenantId === tenantId && e.categoriaId === id
    );
    if (possuiExercicios) {
      throw new Error(
        'Não é possível excluir uma categoria que possui exercícios vinculados.'
      );
    }
    db.categorias = db.categorias.filter(
      (c) => !(c.id === id && c.tenantId === tenantId)
    );
    saveDb(db);
  },

  async listarExercicios(tenantId: string): Promise<Exercicio[]> {
    await delay();
    const db = loadDb();
    return clone(
      db.exercicios
        .filter((e) => e.tenantId === tenantId)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    );
  },

  async buscarExercicioPorId(tenantId: string, id: string): Promise<Exercicio | null> {
    await delay();
    const db = loadDb();
    const ex = db.exercicios.find((e) => e.id === id && e.tenantId === tenantId);
    return ex ? clone(ex) : null;
  },

  async criarExercicio(
    tenantId: string,
    dados: Omit<Exercicio, 'id' | 'tenantId'>
  ): Promise<Exercicio> {
    await delay();
    if (!dados.nome.trim()) {
      throw new Error('O nome do exercício é obrigatório.');
    }
    const db = loadDb();
    const catValida = db.categorias.some(
      (c) => c.id === dados.categoriaId && c.tenantId === tenantId
    );
    if (!catValida) {
      throw new Error('Selecione uma categoria válida.');
    }
    const novo: Exercicio = {
      ...dados,
      nome: dados.nome.trim(),
      descricao: dados.descricao.trim(),
      id: generateId('ex'),
      tenantId,
    };
    db.exercicios.push(novo);
    saveDb(db);
    return clone(novo);
  },

  async atualizarExercicio(
    tenantId: string,
    id: string,
    dados: Omit<Exercicio, 'id' | 'tenantId'>
  ): Promise<Exercicio> {
    await delay();
    if (!dados.nome.trim()) {
      throw new Error('O nome do exercício é obrigatório.');
    }
    const db = loadDb();
    const index = db.exercicios.findIndex((e) => e.id === id && e.tenantId === tenantId);
    if (index === -1) {
      throw new Error('Exercício não encontrado nesta organização.');
    }
    const catValida = db.categorias.some(
      (c) => c.id === dados.categoriaId && c.tenantId === tenantId
    );
    if (!catValida) {
      throw new Error('Selecione uma categoria válida.');
    }
    const atualizado: Exercicio = {
      ...dados,
      nome: dados.nome.trim(),
      descricao: dados.descricao.trim(),
      id,
      tenantId,
    };
    db.exercicios[index] = atualizado;
    saveDb(db);
    return clone(atualizado);
  },

  async removerOuInativarExercicio(
    tenantId: string,
    id: string
  ): Promise<ResultadoExclusao> {
    await delay();
    const db = loadDb();
    const index = db.exercicios.findIndex((e) => e.id === id && e.tenantId === tenantId);
    if (index === -1) {
      throw new Error('Exercício não encontrado nesta organização.');
    }

    const usadoEmTreinos = db.treinamentoItens.some(
      (item) => item.tenantId === tenantId && item.exercicioId === id
    );

    if (usadoEmTreinos) {
      db.exercicios[index] = { ...db.exercicios[index], ativo: false };
      saveDb(db);
      return {
        acao: 'INATIVADO',
        mensagem:
          'Este exercício já foi registrado em treinamentos e foi INATIVADO para preservar o histórico.',
      };
    }

    db.exercicios = db.exercicios.filter(
      (e) => !(e.id === id && e.tenantId === tenantId)
    );
    saveDb(db);
    return {
      acao: 'EXCLUIDO',
      mensagem: 'Exercício removido com sucesso.',
    };
  },

  // =====================================================
  // TREINAMENTOS E ITENS (isolados por tenantId)
  // =====================================================
  async listarTreinamentos(tenantId: string): Promise<Treinamento[]> {
    await delay();
    const db = loadDb();
    return clone(
      db.treinamentos
        .filter((t) => t.tenantId === tenantId)
        .sort((a, b) => b.data.localeCompare(a.data))
    );
  },

  async listarTreinamentoItens(
    tenantId: string,
    treinamentoId?: string
  ): Promise<TreinamentoItem[]> {
    await delay();
    const db = loadDb();
    return clone(
      db.treinamentoItens.filter(
        (i) =>
          i.tenantId === tenantId &&
          (treinamentoId ? i.treinamentoId === treinamentoId : true)
      )
    );
  },

  async buscarTreinamentoPorId(
    tenantId: string,
    id: string
  ): Promise<{ treinamento: Treinamento; itens: TreinamentoItem[] } | null> {
    await delay();
    const db = loadDb();
    const treinamento = db.treinamentos.find(
      (t) => t.id === id && t.tenantId === tenantId
    );
    if (!treinamento) return null;
    const itens = db.treinamentoItens.filter(
      (i) => i.tenantId === tenantId && i.treinamentoId === id
    );
    return { treinamento: clone(treinamento), itens: clone(itens) };
  },

  async criarTreinamento(
    tenantId: string,
    payload: NovoTreinamentoPayload
  ): Promise<{ treinamento: Treinamento; itens: TreinamentoItem[] }> {
    await delay();
    const db = loadDb();

    if (!payload.caoId) {
      throw new Error('Selecione um cão para a sessão.');
    }
    const caoValido = db.caes.some(
      (c) => c.id === payload.caoId && c.tenantId === tenantId
    );
    if (!caoValido) {
      throw new Error('Cão não encontrado nesta organização.');
    }

    const usuarioValido = db.usuarios.some(
      (u) => u.id === payload.usuarioId && u.tenantId === tenantId
    );
    if (!usuarioValido) {
      throw new Error('Responsável pelo treino não pertence a esta organização.');
    }

    if (!payload.data) {
      throw new Error('Informe a data da sessão.');
    }

    if (
      typeof payload.duracaoMinutos !== 'number' ||
      Number.isNaN(payload.duracaoMinutos) ||
      payload.duracaoMinutos < 0
    ) {
      throw new Error('A duração não pode ser negativa.');
    }

    if (!payload.itens || payload.itens.length === 0) {
      throw new Error('Adicione pelo menos um exercício à sessão.');
    }

    for (const [idx, item] of payload.itens.entries()) {
      const exValido = db.exercicios.some(
        (e) => e.id === item.exercicioId && e.tenantId === tenantId
      );
      if (!exValido) {
        throw new Error(`Exercício inválido no item #${idx + 1}.`);
      }
      if (item.tentativas < 0 || !Number.isFinite(item.tentativas)) {
        throw new Error(`Tentativas inválidas no item #${idx + 1}.`);
      }
      if (item.acertos < 0 || item.acertos > item.tentativas) {
        throw new Error(
          `No item #${idx + 1}, os acertos devem estar entre 0 e o número de tentativas (${item.tentativas}).`
        );
      }
    }

    const treinamentoId = generateId('tr');
    const treinamento: Treinamento = {
      id: treinamentoId,
      tenantId,
      caoId: payload.caoId,
      usuarioId: payload.usuarioId,
      data: payload.data,
      duracaoMinutos: payload.duracaoMinutos,
      observacoes: payload.observacoes.trim(),
    };

    const itens: TreinamentoItem[] = payload.itens.map((item, idx) => ({
      ...item,
      id: `${treinamentoId}-item-${idx + 1}`,
      tenantId,
      treinamentoId,
      reforco: item.reforco.trim(),
      observacoes: item.observacoes.trim(),
    }));

    db.treinamentos.push(treinamento);
    db.treinamentoItens.push(...itens);
    saveDb(db);

    return { treinamento: clone(treinamento), itens: clone(itens) };
  },
};

function validarDadosCao(dados: Omit<Cao, 'id' | 'tenantId'>): void {
  if (!dados.nome.trim()) {
    throw new Error('O nome do cão é obrigatório.');
  }
  if (!dados.raca.trim()) {
    throw new Error('A raça do cão é obrigatória.');
  }
  if (!dados.sexo) {
    throw new Error('O sexo do cão é obrigatório.');
  }
  if (!dados.status) {
    throw new Error('O status do cão é obrigatório.');
  }
  if (dados.peso !== undefined && (Number.isNaN(dados.peso) || dados.peso < 0)) {
    throw new Error('O peso deve ser um valor válido e não negativo.');
  }
}
