const db = require('./database');

// Inserir cliente
const inserir = db.prepare(`
  INSERT INTO clientes (nome, telefone, servico, data_servico, valor)
  VALUES (?, ?, ?, ?, ?)
`);

inserir.run(
  'Cliente Teste',
  '75900000000',
  'Limpeza de sofá',
  '2026-04-16',
  150
);

// Buscar clientes
const clientes = db.prepare('SELECT * FROM clientes').all();
console.log(clientes);