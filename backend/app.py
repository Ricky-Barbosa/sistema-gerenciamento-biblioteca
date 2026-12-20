import os, re, functools, uuid
from datetime import datetime
import pymysql
from pymysql.cursors import DictCursor
from flask import Flask, request, jsonify, session, g
from flask_cors import CORS
from werkzeug.security import check_password_hash
from dotenv import load_dotenv
load_dotenv()

# CONFIGURAÇÃO DA APLICAÇÃO

app = Flask(__name__)
app.secret_key = os.environ['SECRET_KEY']
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE='Lax', SESSION_COOKIE_SECURE=os.getenv('COOKIE_SECURE') == '1')
CORS(app, supports_credentials=True, origins=os.getenv('CORS_ORIGINS', 'http://localhost:5173').split(','))


# ERROS E FUNÇÕES DE APOIO

class ApiError(Exception):

    def __init__(self, msg, code=400):
        self.msg, self.code = (msg, code)

def now():
    return datetime.utcnow().replace(microsecond=0)

def iso(d):
    return d.isoformat() + 'Z' if d else None

def conn():
    if 'db' not in g:
        g.db = pymysql.connect(host=os.environ['DB_HOST'], port=int(os.getenv('DB_PORT', 3306)), user=os.environ['DB_USER'], password=os.environ['DB_PASSWORD'], database=os.environ['DB_NAME'], charset='utf8mb4', cursorclass=DictCursor, autocommit=False)
    return g.db

@app.teardown_appcontext
def _close(_):
    d = g.pop('db', None)
    if d:
        d.close()

def q(sql, a=(), one=False):
    with conn().cursor() as c:
        c.execute(sql, a)
        return c.fetchone() if one else c.fetchall()

def x(sql, a=()):
    with conn().cursor() as c:
        c.execute(sql, a)
        return c.lastrowid


# TRATAMENTO DE ERROS


@app.errorhandler(ApiError)
def _api(e):
    _rb()
    return (jsonify(message=e.msg), e.code)

@app.errorhandler(pymysql.err.IntegrityError)
def _int(e):
    _rb()
    return (jsonify(message='Operação viola uma restrição de integridade (registro duplicado ou vinculado a outros dados).'), 409)

@app.errorhandler(pymysql.err.OperationalError)
@app.errorhandler(pymysql.err.InterfaceError)
def _op(e):
    _rb()
    return (jsonify(message='Banco de dados indisponível. Tente novamente em instantes.'), 503)

@app.errorhandler(404)
def _404(e):
    return (jsonify(message='Recurso não encontrado.'), 404)

@app.errorhandler(Exception)
def _any(e):
    _rb()
    app.logger.exception(e)
    return (jsonify(message='Erro interno do servidor.'), 500)

def _rb():
    if 'db' in g:
        try:
            g.db.rollback()
        except Exception:
            pass


# AUTENTICAÇÃO E FUNÇÕES AUXILIARES


def api(f):
    """Exige sessão, executa em transação (commit ao final, rollback em erro)."""

    @functools.wraps(f)
    def w(*a, **k):
        if not session.get('uid'):
            raise ApiError('Não autenticado.', 401)
        u = q('SELECT id,nome,perfil FROM usuarios WHERE id=%s AND ativo=1', (session['uid'],), one=True)
        if not u:
            session.clear()
            raise ApiError('Sessão inválida.', 401)
        g.user = u
        aplicar_bloqueios_atraso()
        r = f(*a, **k)
        conn().commit()
        return r
    return w

def body():
    raw = request.get_data(as_text=True)

    print('\n--- DIAGNÓSTICO DA REQUISIÇÃO ---')
    print('Content-Type:', request.content_type)
    print('Corpo recebido:', repr(raw))

    d = request.get_json(silent=True)

    print('JSON interpretado:', repr(d))
    print('--------------------------------\n')

    if not isinstance(d, dict):
        raise ApiError('Corpo da requisição inválido.')

    return d

def s(d, k, req=False, mx=255):
    v = str(d.get(k) or '').strip()
    if req and (not v):
        raise ApiError(f'Campo obrigatório: {k}.', 422)
    if len(v) > mx:
        raise ApiError(f'Campo {k} excede {mx} caracteres.', 422)
    return v

def cpf_ok(c):
    n = re.sub('\\D', '', c)
    if len(n) != 11 or len(set(n)) == 1:
        return False

    def dv(l):
        t = sum((int(n[i]) * (l + 1 - i) for i in range(l)))
        r = t * 10 % 11
        return 0 if r == 10 else r
    return dv(9) == int(n[9]) and dv(10) == int(n[10])

def config():
    r = {x['chave']: x['valor'] for x in q('SELECT * FROM configuracoes')}
    return dict(prazo=r.get('prazo_emprestimo_dias', 7), limite=r.get('limite_advertencias', 3), duracao=r.get('duracao_bloqueio_dias', 15))

def expirar():
    x("UPDATE bloqueios SET status='expirado' WHERE status='ativo' AND data_fim<=%s", (now(),))

def bloqueio_vigente(cid):
    return q("\n        SELECT *\n        FROM bloqueios\n        WHERE cliente_id=%s\n          AND status='ativo'\n          AND (data_fim IS NULL OR data_fim>%s)\n        ORDER BY data_inicio DESC\n        LIMIT 1\n    ", (cid, now()), one=True)

def aplicar_bloqueios_atraso():
    n = now()
    print('VERIFICANDO BLOQUEIOS AUTOMÁTICOS...')
    x("\n        INSERT INTO bloqueios\n            (cliente_id, data_inicio, data_fim, motivo, emprestimo_id)\n        SELECT\n            e.cliente_id,\n            %s,\n            NULL,\n            'Bloqueio automático: 7 dias completos de atraso',\n            e.id\n        FROM emprestimos e\n        WHERE e.status = 'ativo'\n          AND e.data_prevista_devolucao <= DATE_SUB(%s, INTERVAL 7 DAY)\n          AND NOT EXISTS (\n              SELECT 1\n              FROM bloqueios b\n              WHERE b.emprestimo_id = e.id\n          )\n    ", (n, n))
    print('BLOQUEIOS AUTOMÁTICOS VERIFICADOS.')

# AUTENTICAÇÃO

@app.post('/api/auth/login')
def login():
    d = body()
    u = q('SELECT * FROM usuarios WHERE usuario=%s AND ativo=1', (s(d, 'usuario'),), one=True)
    if not u or not check_password_hash(u['senha_hash'], str(d.get('senha') or '')):
        raise ApiError('Credenciais inválidas.', 401)
    session.clear()
    session['uid'] = u['id']
    return jsonify(usuario=dict(id=u['id'], nome=u['nome'], perfil=u['perfil']))

@app.post('/api/auth/logout')
def logout():
    session.clear()
    return ('', 204)

@app.get('/api/auth/me')
@api
def me():
    return jsonify(g.user)

# CLIENTES

SIT = "CASE\n    WHEN c.status='inativo' THEN 'inativo'\n    WHEN EXISTS(\n        SELECT 1\n        FROM bloqueios b\n        WHERE b.cliente_id=c.id\n          AND b.status='ativo'\n          AND (b.data_fim IS NULL OR b.data_fim>%s)\n    ) THEN 'bloqueado'\n    ELSE 'ativo'\nEND"

def cli(r):
    return dict(id=r['id'], nome=r['nome'], cpf=r['cpf'], email=r['email'], telefone=r['telefone'], dataNascimento=str(r['data_nascimento']), dataCadastro=iso(r['data_cadastro']), status=r.get('situacao', r['status']), emprestimosAtivos=r.get('ativos', 0), advertencias=r.get('adv', 0))

@app.get('/api/clientes')
@api
def clientes_list():
    b = request.args.get('busca', '').strip()
    st = request.args.get('status', '')
    like = f'%{b}%'
    rows = q(f"SELECT * FROM (SELECT c.*, {SIT} situacao, (SELECT COUNT(*) FROM emprestimos e WHERE e.cliente_id=c.id AND e.status='ativo') ativos, (SELECT COUNT(*) FROM advertencias a WHERE a.cliente_id=c.id) adv FROM clientes c) t WHERE (%s='' OR nome LIKE %s OR cpf LIKE %s OR CAST(id AS CHAR)=%s) AND (%s='' OR situacao=%s) ORDER BY nome", (now(), b, like, like, b, st, st))
    return jsonify([cli(r) for r in rows])

@app.post('/api/clientes')
@api
def clientes_create():
    d = body()
    cpf = re.sub('\\D', '', s(d, 'cpf', True))
    if not cpf_ok(cpf):
        raise ApiError('CPF inválido.', 422)
    if q('SELECT 1 FROM clientes WHERE cpf=%s', (cpf,), one=True):
        raise ApiError('CPF já cadastrado.', 409)
    try:
        nasc = datetime.strptime(s(d, 'dataNascimento', True), '%Y-%m-%d').date()
    except ValueError:
        raise ApiError('Data de nascimento inválida.', 422)
    i = x('INSERT INTO clientes (nome,cpf,email,telefone,data_nascimento,data_cadastro) VALUES (%s,%s,%s,%s,%s,%s)', (s(d, 'nome', True, 150), cpf, s(d, 'email', True, 150), s(d, 'telefone', True, 30), nasc, now()))
    return (jsonify(cli(q('SELECT * FROM clientes WHERE id=%s', (i,), one=True))), 201)
@app.put('/api/clientes/<int:i>')
@api
def clientes_update(i):
    d = body()

    cliente = q(
        'SELECT * FROM clientes WHERE id=%s FOR UPDATE',
        (i,),
        one=True
    )

    if not cliente:
        raise ApiError('Cliente não encontrado.', 404)

    cpf = re.sub(r'\D', '', s(d, 'cpf', True))

    if not cpf_ok(cpf):
        raise ApiError('CPF inválido.', 422)

    if q(
        'SELECT 1 FROM clientes WHERE cpf=%s AND id<>%s',
        (cpf, i),
        one=True
    ):
        raise ApiError('CPF já cadastrado para outro cliente.', 409)

    try:
        nasc = datetime.strptime(
            s(d, 'dataNascimento', True),
            '%Y-%m-%d'
        ).date()
    except ValueError:
        raise ApiError('Data de nascimento inválida.', 422)

    x(
        '''
        UPDATE clientes
        SET nome=%s, cpf=%s, email=%s, telefone=%s,
            data_nascimento=%s
        WHERE id=%s
        ''',
        (
            s(d, 'nome', True, 150),
            cpf,
            s(d, 'email', True, 150),
            s(d, 'telefone', True, 30),
            nasc,
            i
        )
    )

    return jsonify(cli(q(
        'SELECT * FROM clientes WHERE id=%s',
        (i,),
        one=True
    )))


@app.patch('/api/clientes/<int:i>/status')
@api
def clientes_status(i):
    st = body().get('status')
    if st not in ('ativo', 'inativo'):
        raise ApiError('Status inválido.', 422)
    if not q('SELECT 1 FROM clientes WHERE id=%s', (i,), one=True):
        raise ApiError('Cliente não encontrado.', 404)
    x('UPDATE clientes SET status=%s WHERE id=%s', (st, i))
    return ('', 204)

# LIVROS

LSQL = "SELECT l.*, c.nome categoria, (SELECT COUNT(*) FROM exemplares e WHERE e.livro_id=l.id) total, (SELECT COUNT(*) FROM exemplares e WHERE e.livro_id=l.id AND e.status='disponivel') disp FROM livros l LEFT JOIN categorias c ON c.id=l.categoria_id"

def lv(r):
    return dict(id=r['id'], titulo=r['titulo'], autores=r['autores'], isbn=r['isbn'] or '', editora=r['editora'] or '', anoPublicacao=r['ano_publicacao'] or 0, categoriaId=r['categoria_id'] or 0, categoria=r['categoria'] or '', descricao=r['descricao'] or '', quantidadeTotal=r['total'], disponiveis=r['disp'])

def cat_id(n):
    if not n:
        return None
    r = q('SELECT id FROM categorias WHERE nome=%s', (n,), one=True)
    return r['id'] if r else x('INSERT INTO categorias (nome) VALUES (%s)', (n,))

def livro_vals(d, ignorar=None):
    isbn = re.sub('[-\\s]', '', s(d, 'isbn', mx=20)) or None
    if isbn and q('SELECT 1 FROM livros WHERE isbn=%s AND id<>%s', (isbn, ignorar or 0), one=True):
        raise ApiError('Já existe um livro cadastrado com este ISBN.', 409)
    ano = d.get('anoPublicacao')
    if ano not in (None, ''):
        if not isinstance(ano, int) or not 1000 <= ano <= datetime.utcnow().year + 1:
            raise ApiError('Ano de publicação inválido.', 422)
    else:
        ano = None
    return (s(d, 'titulo', True, 200), s(d, 'autores', True, 200), isbn, s(d, 'editora', mx=120) or None, ano, cat_id(s(d, 'categoria', mx=80)), s(d, 'descricao', mx=1000) or None)

@app.get('/api/livros')
@api
def livros_list():
    b = request.args.get('busca', '').strip()
    like = f'%{b}%'
    return jsonify([lv(r) for r in q(LSQL + " WHERE (%s='' OR l.titulo LIKE %s OR l.autores LIKE %s OR l.isbn LIKE %s) ORDER BY l.titulo", (b, like, like, like))])

@app.get('/api/livros/<int:i>')
@api
def livros_get(i):
    r = q(LSQL + ' WHERE l.id=%s', (i,), one=True)
    if not r:
        raise ApiError('Livro não encontrado.', 404)
    return jsonify(lv(r))

@app.post('/api/livros')
@api
def livros_create():
    v = livro_vals(body())
    i = x('INSERT INTO livros (titulo,autores,isbn,editora,ano_publicacao,categoria_id,descricao) VALUES (%s,%s,%s,%s,%s,%s,%s)', v)
    return (jsonify(lv(q(LSQL + ' WHERE l.id=%s', (i,), one=True))), 201)

@app.put('/api/livros/<int:i>')
@api
def livros_update(i):
    if not q('SELECT 1 FROM livros WHERE id=%s FOR UPDATE', (i,), one=True):
        raise ApiError('Livro não encontrado.', 404)
    x('UPDATE livros SET titulo=%s,autores=%s,isbn=%s,editora=%s,ano_publicacao=%s,categoria_id=%s,descricao=%s WHERE id=%s', livro_vals(body(), i) + (i,))
    return jsonify(lv(q(LSQL + ' WHERE l.id=%s', (i,), one=True)))

@app.delete('/api/livros/<int:i>')
@api
def livros_delete(i):
    if not q('SELECT 1 FROM livros WHERE id=%s FOR UPDATE', (i,), one=True):
        raise ApiError('Livro não encontrado.', 404)
    if q('SELECT 1 FROM emprestimos e JOIN exemplares x ON x.id=e.exemplar_id WHERE x.livro_id=%s LIMIT 1', (i,), one=True):
        raise ApiError('Não é possível excluir: o livro possui empréstimos ou histórico vinculados.', 409)
    x('DELETE FROM exemplares WHERE livro_id=%s', (i,))
    x('DELETE FROM livros WHERE id=%s', (i,))
    return ('', 204)


# EXEMPLARES
def ex(r):
    return dict(
        id=r['id'],
        livroId=r['livro_id'],
        codigoPatrimonio=r['codigo_patrimonio'],
        localizacao=r['localizacao'] or '',
        status=r['status'],
        estado=r['estado'],
        titulo=r['titulo'],
        clienteEmprestimo=r.get('cliente_emprestimo') or ''
    )
ESQL = '''
    SELECT
        e.*,
        l.titulo,
        c.nome AS cliente_emprestimo
    FROM exemplares e
    JOIN livros l ON l.id = e.livro_id
    LEFT JOIN emprestimos emp
        ON emp.exemplar_id = e.id
        AND emp.status = 'ativo'
    LEFT JOIN clientes c
        ON c.id = emp.cliente_id
'''


@app.get('/api/exemplares')
@api
def exemplares_list():
    st = request.args.get('status', '')
    b = request.args.get('busca', '').strip()
    like = f'%{b}%'
    lid = request.args.get('livroId', '')

    sql = ESQL + """
        WHERE (%s='' OR e.status=%s)
          AND (%s='' OR e.livro_id=%s)
          AND (
              %s=''
              OR l.titulo LIKE %s
              OR e.codigo_patrimonio LIKE %s
              OR e.localizacao LIKE %s
              OR c.nome LIKE %s
          )
        ORDER BY l.titulo, e.id
    """

    parametros = (st, st, lid, lid, b, like, like, like, like)

    return jsonify([ex(r) for r in q(sql, parametros)])


@app.get('/api/exemplares/<int:i>')
@api
def exemplares_get(i):
    r = q(ESQL + ' WHERE e.id=%s', (i,), one=True)
    if not r:
        raise ApiError('Exemplar não encontrado.', 404)
    return jsonify(ex(r))



@app.get('/api/exemplares/<int:i>/historico')
@api
def exemplares_historico(i):

    # Verifica se o exemplar existe
    if not q(
        'SELECT id FROM exemplares WHERE id=%s',
        (i,),
        one=True
    ):
        raise ApiError('Exemplar não encontrado.', 404)

    # Busca o histórico de devoluções do exemplar
    rows = q(
        '''
        SELECT
            h.id,
            h.emprestimo_id,
            h.estado_devolucao,
            h.observacao,
            h.data_registro,
            u.nome AS bibliotecario,
            c.nome AS cliente
        FROM historico_devolucoes h
        JOIN emprestimos e ON e.id = h.emprestimo_id
        JOIN usuarios u ON u.id = h.usuario_id
        JOIN clientes c ON c.id = e.cliente_id
        WHERE e.exemplar_id = %s
        ORDER BY h.data_registro DESC
        ''',
        (i,)
    )

    return jsonify([
        dict(
            id=r['id'],
            emprestimoId=r['emprestimo_id'],
            estado=r['estado_devolucao'],
            observacao=r['observacao'] or '',
            dataRegistro=iso(r['data_registro']),
            bibliotecario=r['bibliotecario'],
            cliente=r['cliente']
        )
        for r in rows
    ])


@app.post('/api/exemplares')
@api
def exemplares_create():
    d = body()
    lid = d.get('livroId')

    if not isinstance(lid, int) or not q(
        'SELECT 1 FROM livros WHERE id=%s', (lid,), one=True
    ):
        raise ApiError('Livro não encontrado.', 404)

    estado = s(d, 'estado') or 'bom'

    if estado not in ('novo', 'bom', 'regular', 'danificado'):
        raise ApiError('Estado físico inválido.', 422)

    # Código temporário e único para inserir o registro
    temporario = f'TMP-{uuid.uuid4().hex}'

    i = x(
        'INSERT INTO exemplares (livro_id, codigo_patrimonio, localizacao, estado) VALUES (%s, %s, %s, %s)',
        (lid, temporario, s(d, 'localizacao', mx=120) or None, estado)
    )

    # Gera o patrimônio usando o ID do exemplar
    base = f'PAT-{i:06d}'
    cod = base
    sufixo = 1

    # Evita conflito com códigos já existentes
    while q(
        'SELECT 1 FROM exemplares WHERE codigo_patrimonio=%s',
        (cod,), one=True
    ):
        cod = f'{base}-{sufixo}'
        sufixo += 1

    x(
        'UPDATE exemplares SET codigo_patrimonio=%s WHERE id=%s',
        (cod, i)
    )

    return (
        jsonify(ex(q(ESQL + ' WHERE e.id=%s', (i,), one=True))),
        201
    )


@app.put('/api/exemplares/<int:i>')
@api
def exemplares_update(i):
    d = body()

    # Busca e bloqueia o exemplar durante a atualização
    exemplar = q(
        'SELECT * FROM exemplares WHERE id=%s FOR UPDATE',
        (i,),
        one=True
    )

    if not exemplar:
        raise ApiError('Exemplar não encontrado.', 404)

    # Valida o estado físico
    estado = s(d, 'estado', True)

    if estado not in ('novo', 'bom', 'regular', 'danificado'):
        raise ApiError('Estado físico inválido.', 422)

    # Atualiza somente localização e estado físico
    x(
        '''
        UPDATE exemplares
        SET localizacao=%s, estado=%s
        WHERE id=%s
        ''',
        (
            s(d, 'localizacao', mx=120) or None,
            estado,
            i
        )
    )

    # Retorna o exemplar atualizado
    return jsonify(
        ex(q(ESQL + ' WHERE e.id=%s', (i,), one=True))
    )


@app.patch('/api/exemplares/<int:i>/status')
@api
def exemplares_status(i):
    st = body().get('status')
    r = q('SELECT status FROM exemplares WHERE id=%s FOR UPDATE', (i,), one=True)
    if not r:
        raise ApiError('Exemplar não encontrado.', 404)
    if st not in ('disponivel', 'indisponivel') or r['status'] == 'emprestado':
        raise ApiError('Alteração de status não permitida (exemplar emprestado ou status inválido).', 409)
    x('UPDATE exemplares SET status=%s WHERE id=%s', (st, i))
    return ('', 204)


# EMPRÉSTIMOS E DEVOLUÇÕES

def emp_view(r):
    n = now()
    st = 'atrasado' if r['status'] == 'ativo' and r['data_prevista_devolucao'] < n else r['status']
    fim = r['data_devolucao'] or n
    return dict(id=r['id'], clienteId=r['cliente_id'], exemplarId=r['exemplar_id'], dataEmprestimo=iso(r['data_emprestimo']), dataPrevistaDevolucao=iso(r['data_prevista_devolucao']), dataDevolucao=iso(r['data_devolucao']), status=st, bibliotecario=r['bibliotecario'], cliente=r['cliente'], livro=r['livro'], exemplar=r['codigo_patrimonio'], atraso=max(0, (fim - r['data_prevista_devolucao']).days))
EMPSQL = 'SELECT e.*, c.nome cliente, l.titulo livro, x.codigo_patrimonio, u.nome bibliotecario FROM emprestimos e JOIN clientes c ON c.id=e.cliente_id JOIN exemplares x ON x.id=e.exemplar_id JOIN livros l ON l.id=x.livro_id JOIN usuarios u ON u.id=e.usuario_id'

@app.get('/api/emprestimos')
@api
def emp_list():
    return jsonify([emp_view(r) for r in q(EMPSQL + ' ORDER BY e.id DESC')])

@app.get('/api/emprestimos/atrasados')
@api
def emp_atrasados():
    return jsonify([emp_view(r) for r in q(EMPSQL + " WHERE e.status='ativo' AND e.data_prevista_devolucao<%s ORDER BY e.data_prevista_devolucao", (now(),))])

@app.get('/api/emprestimos/<int:i>')
@api
def emp_get(i):
    r = q(EMPSQL + ' WHERE e.id=%s', (i,), one=True)
    if not r:
        raise ApiError('Empréstimo não encontrado.', 404)
    return jsonify(emp_view(r))

@app.post('/api/emprestimos')
@api
def emp_create():
    d = body()
    cid = d.get('clienteId')
    ids = d.get('exemplarIds')
    if not isinstance(cid, int) or not isinstance(ids, list) or (not ids) or (not all((isinstance(v, int) for v in ids))):
        raise ApiError('Informe o cliente e ao menos um exemplar.', 422)
    ids = sorted(set(ids))
    expirar()
    c = q('SELECT * FROM clientes WHERE id=%s FOR UPDATE', (cid,), one=True)  # serializa operações do mesmo cliente
    if not c or c['status'] == 'inativo':
        raise ApiError('Cliente inativo ou inexistente.', 409)
    b = bloqueio_vigente(cid)
    if b:
        if b['data_fim'] is None:
            raise ApiError('Cliente bloqueado por atraso. Devolva o livro pendente para regularizar a situação.', 409)
        raise ApiError(f"Cliente bloqueado até {b['data_fim'].strftime('%d/%m/%Y %H:%M')}.", 409)
    ph = ','.join(['%s'] * len(ids))
    rows = q(f'SELECT id,status FROM exemplares WHERE id IN ({ph}) FOR UPDATE', ids)  # trava os exemplares
    if len(rows) != len(ids) or any((r['status'] != 'disponivel' for r in rows)):
        raise ApiError('Exemplar indisponível.', 409)
    n = now()
    prev = n + __import__('datetime').timedelta(days=config()['prazo'])
    out = []
    for e in ids:
        out.append(x('INSERT INTO emprestimos (cliente_id,exemplar_id,data_emprestimo,data_prevista_devolucao,usuario_id) VALUES (%s,%s,%s,%s,%s)', (cid, e, n, prev, g.user['id'])))
        x("UPDATE exemplares SET status='emprestado' WHERE id=%s", (e,))
    return (jsonify(ids=out), 201)


@app.post('/api/emprestimos/<int:i>/devolucao')
@api
def emp_return(i):

    # Recebe os dados enviados pelo frontend
    d = body()

    estado = d.get('estado')

    if estado not in ('novo', 'bom', 'regular', 'danificado'):
        raise ApiError('Estado físico inválido.', 422)

    observacao = s(d, 'observacao', mx=2000) or None

    # Busca e bloqueia o empréstimo durante a operação
    e = q(
        'SELECT * FROM emprestimos WHERE id=%s FOR UPDATE',
        (i,),
        one=True
    )

    if not e or e['status'] != 'ativo':
        raise ApiError('Empréstimo não encontrado ou já devolvido.', 409)

    n = now()

    # Registra o histórico da devolução
    x(
        '''
        INSERT INTO historico_devolucoes
        (emprestimo_id, estado_devolucao, observacao, data_registro, usuario_id)
        VALUES (%s, %s, %s, %s, %s)
        ''',
        (i, estado, observacao, n, g.user['id'])
    )

    # Atualiza o empréstimo
    x(
        "UPDATE emprestimos SET status='devolvido', data_devolucao=%s WHERE id=%s",
        (n, i)
    )

    # Atualiza a situação e o estado físico do exemplar
    x(
        "UPDATE exemplares SET status='disponivel', estado=%s WHERE id=%s",
        (estado, e['exemplar_id'])
    )

    # Expira eventual bloqueio relacionado ao empréstimo
    x(
        '''
        UPDATE bloqueios
        SET status='expirado'
        WHERE emprestimo_id=%s
          AND status='ativo'
        ''',
        (i,)
    )

    # Mantém a regra de advertência por atraso
    atraso = (n - e['data_prevista_devolucao']).days

    if atraso > 0 and not q(
        'SELECT 1 FROM advertencias WHERE emprestimo_id=%s',
        (i,),
        one=True
    ):
        x(
            '''
            INSERT INTO advertencias
            (cliente_id, emprestimo_id, data_registro, motivo, usuario_id)
            VALUES (%s, %s, %s, %s, %s)
            ''',
            (
                e['cliente_id'],
                i,
                n,
                f'Devolução com {atraso} dia(s) de atraso',
                g.user['id']
            )
        )

        cfg = config()
        expirar()

        tot = q('SELECT COUNT(*) t FROM advertencias WHERE cliente_id=%s', (e['cliente_id'],), one=True)['t']

        if tot % cfg['limite'] == 0 and not bloqueio_vigente(e['cliente_id']):
            x(
                '''
                INSERT INTO bloqueios
                (cliente_id, data_inicio, data_fim, motivo)
                VALUES (%s, %s, %s, %s)
                ''',
                (
                    e['cliente_id'],
                    n,
                    n + __import__('datetime').timedelta(days=cfg['duracao']),
                    f'{tot} advertências acumuladas'
                )
            )

    return emp_get(i)



# ADVERTÊNCIAS E BLOQUEIOS

@app.get('/api/advertencias')
@api
def adv_list():
    expirar()
    out = []
    for c in q('SELECT * FROM clientes WHERE id IN (SELECT cliente_id FROM advertencias) ORDER BY nome'):
        ms = q('SELECT * FROM advertencias WHERE cliente_id=%s ORDER BY data_registro', (c['id'],))
        b = bloqueio_vigente(c['id'])
        out.append(dict(cliente=cli(c), total=len(ms), motivos=[dict(id=m['id'], emprestimoId=m['emprestimo_id'], dataRegistro=iso(m['data_registro']), motivo=m['motivo']) for m in ms], bloqueio=dict(dataFim=iso(b['data_fim']), motivo=b['motivo']) if b else None))
    return jsonify(out)

@app.get('/api/bloqueios')
@api
def bloq_list():
    return jsonify([dict(id=b['id'], clienteId=b['cliente_id'], dataInicio=iso(b['data_inicio']), dataFim=iso(b['data_fim']), motivo=b['motivo'], status=b['status']) for b in q('SELECT * FROM bloqueios ORDER BY id DESC')])


# DASHBOARD E CONFIGURAÇÕES


@app.get('/api/dashboard')
@api
def dash():
    expirar()
    n = now()

    c = lambda sql, a=(): list(q(sql, a, one=True).values())[0]

    return jsonify(
        clientes=c('SELECT COUNT(*) FROM clientes'),

        livros=c('SELECT COUNT(*) FROM livros'),

        disponiveis=c(
            "SELECT COUNT(*) FROM exemplares WHERE status='disponivel'"
        ),

        ativos=c(
            "SELECT COUNT(*) FROM emprestimos WHERE status='ativo'"
        ),

        atrasados=c(
            """
            SELECT COUNT(*)
            FROM emprestimos
            WHERE status='ativo'
              AND data_prevista_devolucao < %s
            """,
            (n,)
        ),

        hoje=c(
            """
            SELECT COUNT(*)
            FROM emprestimos
            WHERE status='devolvido'
              AND DATE(CONVERT_TZ(data_devolucao, '+00:00', '-03:00'))
                  = DATE(CONVERT_TZ(%s, '+00:00', '-03:00'))
            """,
            (n,)
        ),

        bloqueados=c(
            """
            SELECT COUNT(DISTINCT cliente_id)
            FROM bloqueios
            WHERE status='ativo'
              AND (data_fim IS NULL OR data_fim > %s)
            """,
            (n,)
        ),

        advertencias=c(
            'SELECT COUNT(*) FROM advertencias'
        )
    )

def cfg_out():
    k = config()
    return dict(prazoEmprestimoDias=k['prazo'], limiteAdvertencias=k['limite'], duracaoBloqueioDias=k['duracao'])

@app.get('/api/configuracoes')
@api
def cfg_get():
    return jsonify(cfg_out())

@app.put('/api/configuracoes')
@api
def cfg_put():
    if g.user['perfil'] != 'administrador':
        raise ApiError('Permissão negada.', 403)
    d = body()
    for k, col in (('prazoEmprestimoDias', 'prazo_emprestimo_dias'), ('limiteAdvertencias', 'limite_advertencias'), ('duracaoBloqueioDias', 'duracao_bloqueio_dias')):
        v = d.get(k)
        if not isinstance(v, int) or not 1 <= v <= 365:
            raise ApiError(f'Valor inválido para {k}.', 422)
        x('REPLACE INTO configuracoes (chave,valor) VALUES (%s,%s)', (col, v))
    return jsonify(cfg_out())

print(app.url_map)
if __name__ == '__main__':
    app.run(host='127.0.0.1', port=int(os.getenv('PORT', 3000)))
