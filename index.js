const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const db = require('./banco');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const conversas = {};

// CLIENTE
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

// QR
client.on('qr', (qr) => {
    console.log('📱 Escaneia o QR Code:');
    qrcode.generate(qr, { small: true });
});

// READY
client.on('ready', () => {
    console.log('✅ Fênix conectado!');
});

// MENSAGENS
client.on('message', async (msg) => {
    try {

        if (msg.fromMe) return;
        if (msg.from.includes('@g.us')) return;

        const numero = msg.from;
        const texto = msg.body.trim();

        if (!conversas[numero]) conversas[numero] = { etapa: 0 };
        const conv = conversas[numero];

        // ETAPA 0
        if (conv.etapa === 0) {
            await msg.reply(
                '🔥 *Fênix Higienização*\n\n' +
                '1 - Orçamento\n2 - Preços\n3 - Atendente'
            );
            conv.etapa = 1;
            return;
        }

        // MENU
        if (conv.etapa === 1) {
            if (texto === '1') {
                await msg.reply('Qual seu nome?');
                conv.etapa = 2;
            } else {
                await msg.reply('Digite 1, 2 ou 3');
            }
            return;
        }

        // NOME
        if (conv.etapa === 2) {
            conv.nome = texto;
            await msg.reply('📍 Endereço completo?');
            conv.etapa = 3;
            return;
        }

        // ENDEREÇO
        if (conv.etapa === 3) {
            conv.endereco = texto;
            await msg.reply('🧹 Serviço: 1 Sofá / 2 Colchão / 3 Cadeira / 4 Tapete / 5 Carro');
            conv.etapa = 4;
            return;
        }

        // SERVIÇO
        if (conv.etapa === 4) {
            const servicos = {
                '1': 'Sofá',
                '2': 'Colchão',
                '3': 'Cadeira',
                '4': 'Tapete',
                '5': 'Carro'
            };

            if (!servicos[texto]) return msg.reply('Escolha 1 a 5');

            conv.servico = servicos[texto];

            await msg.reply('📸 Envie uma foto do item');
            conv.etapa = 5;
            return;
        }

        // FOTO
        if (conv.etapa === 5) {
            if (!msg.hasMedia) return msg.reply('Envie uma foto');

            conv.foto = true;

            await msg.reply('📅 Data (DD/MM/AAAA)');
            conv.etapa = 6;
            return;
        }

        // DATA
        if (conv.etapa === 6) {
            conv.data = texto;

            await msg.reply('🕐 Horário?');
            conv.etapa = 7;
            return;
        }

        // HORÁRIO
        if (conv.etapa === 7) {
            conv.horario = texto;

            // 🔥 SALVA O PEDIDO NO SISTEMA AQUI (ANTES DO PAGAMENTO)
            const pedido = {
                nome: conv.nome,
                telefone: numero.replace('@c.us', ''),
                endereco: conv.endereco,
                servico: conv.servico,
                data: conv.data,
                horario: conv.horario,
                pagamento: 'pendente',
                status: 'aguardando pagamento',
                comprovante: null
            };

            db.inserirCliente(pedido);

            await msg.reply(
                `✅ *Pedido registrado!*\n\n` +
                `👤 ${conv.nome}\n🧹 ${conv.servico}\n📅 ${conv.data} ${conv.horario}\n\n` +
                `💳 Pagamento:\n1 Pix\n2 Dinheiro\n3 Cartão`
            );

            conv.etapa = 8;
            return;
        }

        // PAGAMENTO
        if (conv.etapa === 8) {

            // PIX
            if (texto === '1') {
                await msg.reply(
                    `💰 PIX:\nmiriandejesusilvas@gmail.com\n\nEnvie o comprovante aqui 📲`
                );
                conv.pagamento = 'pix';
                conv.etapa = 9;
                return;
            }

            // DINHEIRO
            if (texto === '2') {
                db.atualizarStatus(numero.replace('@c.us', ''), 'dinheiro');

                await msg.reply('💵 Dinheiro confirmado no local!');

                delete conversas[numero];
                return;
            }

            // CARTÃO
            if (texto === '3') {
                db.atualizarStatus(numero.replace('@c.us', ''), 'cartao');

                await msg.reply('💳 Cartão selecionado (pode ter taxa)');

                delete conversas[numero];
                return;
            }

            return msg.reply('Digite 1, 2 ou 3');
        }

        // COMPROVANTE (NÃO CONFIRMA AUTOMATICO)
        if (conv.etapa === 9) {
            if (msg.hasMedia) {

                // 🔥 SALVA COMPROVANTE MAS NÃO CONFIRMA PAGAMENTO
                db.salvarComprovante(numero.replace('@c.us', ''), 'pix_pendente');

                await msg.reply(
                    '📩 Comprovante recebido!\n\n' +
                    '⏳ Aguarde confirmação do atendente.'
                );

                delete conversas[numero];
            } else {
                await msg.reply('Envie o comprovante');
            }
        }

    } catch (err) {
        console.log('Erro:', err);
    }
});

client.initialize();

// API
app.get('/clientes', (req, res) => res.json(db.listarClientes()));

app.post('/confirmar-pagamento', (req, res) => {
    const { telefone } = req.body;

    db.atualizarStatus(telefone, 'pago');

    res.json({ ok: true });
});

app.listen(3000, () => {
    console.log('🔥 Fênix rodando na porta 3000');
});