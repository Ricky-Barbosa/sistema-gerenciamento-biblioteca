-- ============================================================
-- Sistema Web de Gerenciamento de Biblioteca
-- Schema de referência para uma instalação nova
-- Compatibilidade: MySQL 8.0+ / MariaDB recente
--
-- ATENÇÃO:
-- Este arquivo cria a estrutura do banco. Não é uma migração
-- para atualizar tabelas existentes e não insere dados pessoais.
-- ============================================================

CREATE DATABASE IF NOT EXISTS biblioteca
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE biblioteca;

-- ------------------------------------------------------------
-- Usuários do sistema
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id INT NOT NULL AUTO_INCREMENT,
    nome VARCHAR(120) NOT NULL,
    usuario VARCHAR(120) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    perfil ENUM('bibliotecario', 'administrador') NOT NULL DEFAULT 'bibliotecario',
    ativo TINYINT(1) NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    UNIQUE KEY uq_usuarios_usuario (usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Categorias e livros
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
    id INT NOT NULL AUTO_INCREMENT,
    nome VARCHAR(80) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_categorias_nome (nome)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS livros (
    id INT NOT NULL AUTO_INCREMENT,
    titulo VARCHAR(200) NOT NULL,
    autores VARCHAR(200) NOT NULL,
    isbn VARCHAR(13) NULL,
    editora VARCHAR(120) NULL,
    ano_publicacao SMALLINT NULL,
    categoria_id INT NULL,
    descricao TEXT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_livros_isbn (isbn),
    KEY idx_livros_categoria_id (categoria_id),
    CONSTRAINT fk_livros_categoria
        FOREIGN KEY (categoria_id)
        REFERENCES categorias (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Clientes e exemplares físicos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
    id INT NOT NULL AUTO_INCREMENT,
    nome VARCHAR(150) NOT NULL,
    cpf CHAR(11) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telefone VARCHAR(30) NOT NULL,
    data_nascimento DATE NOT NULL,
    data_cadastro DATETIME NOT NULL,
    status ENUM('ativo', 'inativo') NOT NULL DEFAULT 'ativo',
    observacoes TEXT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_clientes_cpf (cpf)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exemplares (
    id INT NOT NULL AUTO_INCREMENT,
    livro_id INT NOT NULL,
    codigo_patrimonio VARCHAR(40) NOT NULL,
    localizacao VARCHAR(120) NULL,
    status ENUM('disponivel', 'emprestado', 'indisponivel') NOT NULL DEFAULT 'disponivel',
    estado ENUM('novo', 'bom', 'regular', 'danificado') NOT NULL DEFAULT 'bom',
    PRIMARY KEY (id),
    UNIQUE KEY uq_exemplares_codigo_patrimonio (codigo_patrimonio),
    KEY idx_exemplares_livro_id (livro_id),
    CONSTRAINT fk_exemplares_livro
        FOREIGN KEY (livro_id)
        REFERENCES livros (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Empréstimos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS emprestimos (
    id INT NOT NULL AUTO_INCREMENT,
    cliente_id INT NOT NULL,
    exemplar_id INT NOT NULL,
    data_emprestimo DATETIME NOT NULL,
    data_prevista_devolucao DATETIME NOT NULL,
    data_devolucao DATETIME NULL,
    status ENUM('ativo', 'devolvido', 'cancelado') NOT NULL DEFAULT 'ativo',
    usuario_id INT NOT NULL,
    observacoes TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_emprestimos_status (status),
    KEY idx_emprestimos_cliente_id (cliente_id),
    KEY idx_emprestimos_exemplar_id (exemplar_id),
    KEY idx_emprestimos_usuario_id (usuario_id),
    CONSTRAINT fk_emprestimos_cliente
        FOREIGN KEY (cliente_id)
        REFERENCES clientes (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_emprestimos_exemplar
        FOREIGN KEY (exemplar_id)
        REFERENCES exemplares (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_emprestimos_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Advertências
-- UNIQUE(emprestimo_id) evita mais de uma advertência por empréstimo.
-- usuario_id é NULLABLE, conforme o diagrama e a definição informada.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS advertencias (
    id INT NOT NULL AUTO_INCREMENT,
    cliente_id INT NOT NULL,
    emprestimo_id INT NOT NULL,
    data_registro DATETIME NOT NULL,
    motivo VARCHAR(255) NOT NULL,
    usuario_id INT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_advertencias_emprestimo (emprestimo_id),
    KEY idx_advertencias_cliente_id (cliente_id),
    KEY idx_advertencias_usuario_id (usuario_id),
    CONSTRAINT fk_advertencias_cliente
        FOREIGN KEY (cliente_id)
        REFERENCES clientes (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_advertencias_emprestimo
        FOREIGN KEY (emprestimo_id)
        REFERENCES emprestimos (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_advertencias_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Bloqueios
-- Estrutura alinhada ao SHOW CREATE TABLE enviado:
-- data_fim e emprestimo_id aceitam NULL; emprestimo_id é UNIQUE.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bloqueios (
    id INT NOT NULL AUTO_INCREMENT,
    cliente_id INT NOT NULL,
    data_inicio DATETIME NOT NULL,
    data_fim DATETIME NULL,
    motivo VARCHAR(255) NOT NULL,
    status ENUM('ativo', 'expirado') NOT NULL DEFAULT 'ativo',
    emprestimo_id INT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bloqueios_emprestimo (emprestimo_id),
    KEY idx_bloqueios_cliente_id (cliente_id),
    CONSTRAINT fk_bloqueios_cliente
        FOREIGN KEY (cliente_id)
        REFERENCES clientes (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_bloqueios_emprestimo
        FOREIGN KEY (emprestimo_id)
        REFERENCES emprestimos (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Histórico de devoluções
-- UNIQUE(emprestimo_id) permite um registro de histórico por empréstimo.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS historico_devolucoes (
    id INT NOT NULL AUTO_INCREMENT,
    emprestimo_id INT NOT NULL,
    estado_devolucao ENUM('novo', 'bom', 'regular', 'danificado') NOT NULL,
    observacao TEXT NULL,
    data_registro DATETIME NOT NULL,
    usuario_id INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_historico_devolucoes_emprestimo (emprestimo_id),
    KEY idx_historico_devolucoes_usuario_id (usuario_id),
    CONSTRAINT fk_historico_emprestimo
        FOREIGN KEY (emprestimo_id)
        REFERENCES emprestimos (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_historico_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Configurações do sistema
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS configuracoes (
    chave VARCHAR(60) NOT NULL,
    valor INT NOT NULL,
    PRIMARY KEY (chave)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO configuracoes (chave, valor) VALUES
    ('prazo_emprestimo_dias', 7),
    ('limite_advertencias', 3),
    ('duracao_bloqueio_dias', 15);
