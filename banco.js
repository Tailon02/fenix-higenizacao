const fs = require('fs');

const ARQUIVO = 'clientes.json';

if (!fs.existsSync(ARQUIVO)) {
  fs.writeFileSync(ARQUIVO, JSON.stringify([]));
}

function ler() {
  return JSON.parse(fs.readFileSync(ARQUIVO));
}

function salvar(dados) {
  fs.writeFileSync(ARQUIVO, JSON.stringify(dados, null, 2));
}

function inserirCliente(cliente) {
  const dados = ler();
  dados.push({ id: Date.now(), ...cliente });
  salvar(dados);
}

function listarClientes() {
  return ler();
}

function deletarCliente(id) {
  let dados = ler();
  dados = dados.filter(c => c.id != id);
  salvar(dados);
}

module.exports = { inserirCliente, listarClientes, deletarCliente };