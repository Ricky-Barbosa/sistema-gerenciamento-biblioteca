# Sistema Web de Gerenciamento de Biblioteca

Aplicação web para apoiar o gerenciamento de uma biblioteca, com cadastro e consulta de livros, clientes e exemplares, controle de empréstimos e devoluções, advertências, bloqueios e acompanhamento por dashboard.

> **Projeto acadêmico/portfólio.** Antes de utilizar em ambiente real, revise as configurações de segurança, políticas de backup, permissões do banco e implantação HTTPS.

## Tecnologias Utilizadas

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Axios e React Router.
- **Backend:** Python, Flask, Flask-CORS e PyMySQL.
- **Banco de dados:** MySQL 8 (o schema utiliza recursos compatíveis com MariaDB recente).
- **Autenticação:** sessão/cookie HttpOnly; senhas armazenadas com hash.

## Uso de Inteligência Artificial

Durante o desenvolvimento deste projeto, foram utilizadas ferramentas de Inteligência Artificial como apoio ao processo de implementação e aperfeiçoamento do sistema.

A IA foi utilizada principalmente para:

- Aperfeiçoamento da interface e da experiência do usuário (UI/UX).
- Apoio na identificação e correção de problemas.
- Sugestões de melhorias na organização e estruturação do código.
- Apoio na elaboração e revisão da documentação.

As sugestões geradas pelas ferramentas foram avaliadas e adaptadas conforme as necessidades do projeto, com testes e validações durante o desenvolvimento.

## Funcionalidades

- Autenticação de usuários.
- Cadastro, listagem e pesquisa de clientes.
- Cadastro e gerenciamento de livros e categorias.
- Controle individual de exemplares, incluindo código de patrimônio, localização, situação de circulação e condição física.
- Registro de empréstimos e devoluções.
- Limite de até três exemplares por empréstimo (regra implementada no backend).
- Registro de condição física e observações na devolução.
- Histórico de devoluções por exemplar.
- Controle de advertências e bloqueios.
- Dashboard com indicadores de operação.
- Configurações de prazo de empréstimo e regras de advertência/bloqueio.

## Estrutura do repositório

```text
sistema-biblioteca/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── schema.sql
│   ├── seed.py
│   └── .env.example
├── docs/
│   └── Documentacao_Sistema_Biblioteca.docx
├── public/
├── src/
│   ├── components/
│   ├── config/
│   ├── contexts/
│   ├── pages/
│   ├── routes/
│   ├── schemas/
│   ├── services/
│   ├── types/
│   └── utils/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Requisitos

- Node.js e npm.
- Python 3.10 ou superior.
- MySQL 8.0 (ou MariaDB compatível).
- Git (para clonar/versionar o projeto).

## Como configurar e executar

### 1. Obter o projeto

```bash
git clone URL_DO_REPOSITORIO
cd sistema-biblioteca
```

### 2. Criar o banco de dados

Execute o script de estrutura:

```bash
mysql -u root -p < backend/schema.sql
```

O script cria o banco `biblioteca`, as tabelas e as configurações iniciais.

### 3. Configurar o backend

No Windows PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
```

Edite `backend/.env` com os dados do seu MySQL. Se o servidor MySQL estiver em outra porta, ajuste `DB_PORT` (por exemplo, `3307`).

Crie e ative o ambiente virtual:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Instale as dependências:

```powershell
pip install -r requirements.txt
```

Crie o primeiro usuário administrador:

```powershell
python seed.py
```

O comando utiliza `ADMIN_NOME`, `ADMIN_USUARIO` e `ADMIN_SENHA` definidos no `backend/.env`. Defina uma senha forte antes de executar.

Inicie a API:

```powershell
python app.py
```

Por padrão, a API fica disponível em `http://localhost:3000/api`.

### 4. Configurar o frontend

Em outro terminal, na pasta raiz do projeto:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

A aplicação fica disponível, por padrão, em `http://localhost:5173`.

O arquivo `.env` da raiz deve manter `VITE_DEMO_MODE=false` para utilizar a API Flask. Para demonstração isolada com dados simulados, altere para `VITE_DEMO_MODE=true`.

### 5. Gerar build de produção

Na raiz do projeto:

```bash
npm run build
```

Os arquivos gerados ficam na pasta `dist/` (não versionada).

## Banco de dados

O modelo é relacional. Entre as entidades principais estão usuários, clientes, categorias, livros, exemplares, empréstimos, advertências, bloqueios, configurações e histórico de devoluções.

- Um livro pode possuir vários exemplares físicos.
- Cada exemplar possui código de patrimônio próprio.
- Os empréstimos relacionam cliente, exemplar e usuário responsável.
- O histórico registra a condição física informada na devolução, observações, data e usuário responsável.
- As chaves estrangeiras e restrições de unicidade ajudam a preservar a integridade dos registros.

O script `backend/schema.sql` é a referência para criação do banco em uma instalação nova.

## Segurança e arquivos locais

- **Nunca** publique `.env`, senhas, tokens, chaves secretas, dumps com dados pessoais ou credenciais.
- Configure os valores locais em arquivos `.env`, criados a partir dos exemplos `.env.example`.
- O `.gitignore` exclui ambientes virtuais, dependências, builds, arquivos de ambiente e arquivos compactados.
- Use dados fictícios ao demonstrar o sistema publicamente.
- Em produção, utilize HTTPS e configure `COOKIE_SECURE=1`, além de restringir origens CORS e permissões do usuário MySQL.

## Documentação

A documentação acadêmica do projeto está em `docs/Documentacao_Sistema_Biblioteca.docx`.

## Estado do projeto

Esta publicação representa uma versão de referência do projeto para portfólio. Melhorias e correções futuras devem ser registradas em commits e releases separados.
