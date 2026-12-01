export type PerfilUsuario = 'ADMIN' | 'TREINADOR';

export type StatusAtivo = 'ATIVO' | 'INATIVO';

export type SexoCao = 'Macho' | 'Fêmea';

export type EspecialidadeCao =
  | 'busca e resgate'
  | 'detecção'
  | 'patrulhamento'
  | 'obediência';

export type NivelAceitacao = 'Excelente' | 'Boa' | 'Regular' | 'Ruim';

export type Escala1a5 = 1 | 2 | 3 | 4 | 5;

export interface Tenant {
  id: string;
  nome: string;
  tipo: string;
  status: StatusAtivo;
}

export interface Usuario {
  id: string;
  tenantId: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
}

export interface Tutor {
  id: string;
  tenantId: string;
  nome: string;
  telefone: string;
  email: string;
  documento: string;
  observacoes: string;
}

export interface Cao {
  id: string;
  tenantId: string;
  tutorId?: string;
  nome: string;
  raca: string;
  sexo: SexoCao;
  nascimento?: string;
  peso?: number;
  foto?: string;
  especialidade?: EspecialidadeCao;
  observacoes?: string;
  status: StatusAtivo;
}

export interface Categoria {
  id: string;
  tenantId: string;
  nome: string;
}

export interface Exercicio {
  id: string;
  tenantId: string;
  categoriaId: string;
  nome: string;
  descricao: string;
  ativo: boolean;
}

export interface Treinamento {
  id: string;
  tenantId: string;
  caoId: string;
  usuarioId: string;
  data: string; // YYYY-MM-DD
  duracaoMinutos: number;
  observacoes: string;
}

export interface TreinamentoItem {
  id: string;
  tenantId: string;
  treinamentoId: string;
  exercicioId: string;
  tentativas: number;
  acertos: number;
  aceitacao: NivelAceitacao;
  dificuldade: Escala1a5;
  concentracao: Escala1a5;
  reforco: string;
  observacoes: string;
}

export interface DatabaseState {
  tenants: Tenant[];
  usuarios: Usuario[];
  tutores: Tutor[];
  caes: Cao[];
  categorias: Categoria[];
  exercicios: Exercicio[];
  treinamentos: Treinamento[];
  treinamentoItens: TreinamentoItem[];
}
