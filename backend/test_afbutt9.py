import sqlite3
import auth
import requests

conn = sqlite3.connect('quantem_poc.db')
c = conn.cursor()
hashed = auth.get_password_hash('password')
c.execute('UPDATE users SET hashed_password=? WHERE username="afbutt9"', (hashed,))
conn.commit()
conn.close()

token = requests.post('http://127.0.0.1:8001/token', data={'username': 'afbutt9', 'password': 'password'}).json()['access_token']
res = requests.get('http://127.0.0.1:8001/projects', headers={'Authorization': 'Bearer ' + token})
print(res.status_code)
print(res.text)
