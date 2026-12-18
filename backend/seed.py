
"""Cria o primeiro usuário administrador.
Uso: python seed.py
"""

import os
import sys
import pymysql

from dotenv import load_dotenv
from werkzeug.security import generate_password_hash

load_dotenv()

# Verifica as configurações obrigatórias
variaveis = [
    'DB_HOST',
    'DB_USER',
    'DB_PASSWORD',
    'DB_NAME',
    'ADMIN_NOME',
    'ADMIN_USUARIO',
    'ADMIN_SENHA'
]

faltando = [v for v in variaveis if not os.getenv(v)]

if faltando:
    print(
        'Erro: configure as seguintes variáveis no arquivo .env: '
        + ', '.join(faltando)
    )
    sys.exit(1)

conexao = None

try:
    conexao = pymysql.connect(
        host=os.environ['DB_HOST'],
        port=int(os.getenv('DB_PORT', 3306)),
        user=os.environ['DB_USER'],
        password=os.environ['DB_PASSWORD'],
        database=os.environ['DB_NAME'],
        charset='utf8mb4'
    )

    with conexao.cursor() as cur:
        cur.execute(
            'SELECT id FROM usuarios WHERE usuario = %s',
            (os.environ['ADMIN_USUARIO'],)
        )

        if cur.fetchone():
            print('Usuário administrador já existe.')
        else:
            senha_hash = generate_password_hash(
                os.environ['ADMIN_SENHA']
            )

            cur.execute(
                '''
                INSERT INTO usuarios
                (nome, usuario, senha_hash, perfil)
                VALUES (%s, %s, %s, %s)
                ''',
                (
                    os.environ['ADMIN_NOME'],
                    os.environ['ADMIN_USUARIO'],
                    senha_hash,
                    'administrador'
                )
            )

            conexao.commit()
            print('Usuário administrador criado com sucesso.')

except pymysql.MySQLError as erro:
    print(f'Erro ao acessar o banco de dados: {erro}')
    sys.exit(1)

finally:
    if conexao:
        conexao.close()
