-- K9 Track — Modelo físico (PostgreSQL)
-- Banco compartilhado com isolamento por tenant_id.
-- UNIQUE (id, tenant_id) nas tabelas-pai permite FKs compostas,
-- que impedem um registro apontar para outro tenant.

CREATE TABLE tenants (
  id          BIGSERIAL    PRIMARY KEY,
  nome        VARCHAR(120) NOT NULL,
  tipo        VARCHAR(40)  NOT NULL,
  status      VARCHAR(10)  NOT NULL DEFAULT 'ATIVO' CHECK (status IN ('ATIVO','INATIVO')),
  criado_em   TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE TABLE usuarios (
  id          BIGSERIAL    PRIMARY KEY,
  tenant_id   BIGINT       NOT NULL REFERENCES tenants(id),
  nome        VARCHAR(120) NOT NULL,
  email       VARCHAR(160) NOT NULL UNIQUE,
  senha_hash  VARCHAR(255) NOT NULL,
  perfil      VARCHAR(20)  NOT NULL CHECK (perfil IN ('ADMIN','TREINADOR')),
  ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
  criado_em   TIMESTAMP    NOT NULL DEFAULT now(),
  UNIQUE (id, tenant_id)
);

CREATE TABLE tutores (
  id          BIGSERIAL    PRIMARY KEY,
  tenant_id   BIGINT       NOT NULL REFERENCES tenants(id),
  nome        VARCHAR(120) NOT NULL,
  telefone    VARCHAR(20),
  email       VARCHAR(160),
  documento   VARCHAR(20),
  observacoes TEXT,
  UNIQUE (id, tenant_id)
);

CREATE TABLE caes (
  id            BIGSERIAL    PRIMARY KEY,
  tenant_id     BIGINT       NOT NULL REFERENCES tenants(id),
  tutor_id      BIGINT,
  nome          VARCHAR(80)  NOT NULL,
  raca          VARCHAR(80)  NOT NULL,
  sexo          CHAR(1)      NOT NULL CHECK (sexo IN ('M','F')),
  nascimento    DATE,
  peso_kg       NUMERIC(5,2) CHECK (peso_kg > 0),
  foto_url      VARCHAR(255),
  especialidade VARCHAR(30)  CHECK (especialidade IN ('BUSCA_RESGATE','DETECCAO','PATRULHAMENTO','OBEDIENCIA')),
  observacoes   TEXT,
  status        VARCHAR(10)  NOT NULL DEFAULT 'ATIVO' CHECK (status IN ('ATIVO','INATIVO')),
  UNIQUE (id, tenant_id),
  FOREIGN KEY (tutor_id, tenant_id) REFERENCES tutores(id, tenant_id)
);

CREATE TABLE categorias (
  id          BIGSERIAL   PRIMARY KEY,
  tenant_id   BIGINT      NOT NULL REFERENCES tenants(id),
  nome        VARCHAR(60) NOT NULL,
  UNIQUE (tenant_id, nome),
  UNIQUE (id, tenant_id)
);

CREATE TABLE exercicios (
  id           BIGSERIAL    PRIMARY KEY,
  tenant_id    BIGINT       NOT NULL REFERENCES tenants(id),
  categoria_id BIGINT       NOT NULL,
  nome         VARCHAR(100) NOT NULL,
  descricao    TEXT,
  ativo        BOOLEAN      NOT NULL DEFAULT TRUE,
  UNIQUE (tenant_id, nome),
  UNIQUE (id, tenant_id),
  FOREIGN KEY (categoria_id, tenant_id) REFERENCES categorias(id, tenant_id)
);

CREATE TABLE treinamentos (
  id           BIGSERIAL PRIMARY KEY,
  tenant_id    BIGINT    NOT NULL REFERENCES tenants(id),
  cao_id       BIGINT    NOT NULL,
  usuario_id   BIGINT    NOT NULL,
  data         DATE      NOT NULL,
  duracao_min  INTEGER   NOT NULL CHECK (duracao_min >= 0),
  observacoes  TEXT,
  criado_em    TIMESTAMP NOT NULL DEFAULT now(),
  UNIQUE (id, tenant_id),
  FOREIGN KEY (cao_id, tenant_id)     REFERENCES caes(id, tenant_id),
  FOREIGN KEY (usuario_id, tenant_id) REFERENCES usuarios(id, tenant_id)
);

CREATE TABLE treinamento_itens (
  id              BIGSERIAL    PRIMARY KEY,
  tenant_id       BIGINT       NOT NULL REFERENCES tenants(id),
  treinamento_id  BIGINT       NOT NULL,
  exercicio_id    BIGINT       NOT NULL,
  tentativas      INTEGER      NOT NULL CHECK (tentativas >= 0),
  acertos         INTEGER      NOT NULL,
  aceitacao       VARCHAR(10)  CHECK (aceitacao IN ('EXCELENTE','BOA','REGULAR','RUIM')),
  dificuldade     SMALLINT     CHECK (dificuldade BETWEEN 1 AND 5),
  concentracao    SMALLINT     CHECK (concentracao BETWEEN 1 AND 5),
  reforco         VARCHAR(100),
  observacoes     TEXT,
  CHECK (acertos BETWEEN 0 AND tentativas),
  UNIQUE (id, tenant_id),
  FOREIGN KEY (treinamento_id, tenant_id) REFERENCES treinamentos(id, tenant_id) ON DELETE CASCADE,
  FOREIGN KEY (exercicio_id, tenant_id)   REFERENCES exercicios(id, tenant_id)
);

-- Opcional
CREATE TABLE avaliacoes (
  id                   BIGSERIAL   PRIMARY KEY,
  tenant_id            BIGINT      NOT NULL REFERENCES tenants(id),
  treinamento_item_id  BIGINT      NOT NULL,
  criterio             VARCHAR(60) NOT NULL,
  nota                 SMALLINT    NOT NULL CHECK (nota BETWEEN 1 AND 5),
  FOREIGN KEY (treinamento_item_id, tenant_id) REFERENCES treinamento_itens(id, tenant_id) ON DELETE CASCADE
);

-- Índices para consultas filtradas por tenant e para o dashboard
CREATE INDEX idx_caes_tenant_status        ON caes (tenant_id, status);
CREATE INDEX idx_exercicios_tenant_cat     ON exercicios (tenant_id, categoria_id);
CREATE INDEX idx_treinamentos_tenant_cao   ON treinamentos (tenant_id, cao_id, data);
CREATE INDEX idx_treinamentos_tenant_data  ON treinamentos (tenant_id, data);
CREATE INDEX idx_itens_treinamento         ON treinamento_itens (treinamento_id);
CREATE INDEX idx_itens_tenant_exercicio    ON treinamento_itens (tenant_id, exercicio_id);
