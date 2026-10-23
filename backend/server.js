const express = require('express');
const mysql2 = require('mysql2/promise');
const bcrypt = require('bcrypt');
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(express.static(require('path').join(__dirname, '..', 'frontend')));

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    port: Number(process.env.DB_PORT || 3306),
    password: '',
    database: process.env.DB_NAME || 'AdotaPet'
};

async function consultar(consultaSql, valores = []) {
    const conexao = await mysql2.createConnection(dbConfig);
    try {
        const [resultado] = await conexao.execute(consultaSql, valores);
        return resultado
    } finally {
        await conexao.end()
    }
}

app.post("/api/animais", async (req, res) => {
    try {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({ erro: "Envie os dados do cadastro." })
        }

        const { nome, nomeAnimal, especie, raca, sexo, idade, porte, cor, cidade, estado } = req.body;
        const nomeInformado = nomeAnimal ?? nome;
        if (
            typeof nomeInformado !== "string" ||
            typeof especie !== "string" ||
            typeof raca !== "string" ||
            typeof sexo !== "string" ||
            (typeof idade !== "string" && typeof idade !== "number") ||
            typeof porte !== "string" ||
            typeof cor !== "string" ||
            typeof cidade !== "string" ||
            typeof estado !== "string"
        ) {
            return res.status(400).json({ erro: "Preencha todos os campos." })
        }

        const nomeLimpo = nomeInformado.trim().toLowerCase();
        const especieLimpo = especie.trim().toLowerCase();
        const racaLimpo = raca.trim().toLowerCase();
        const sexoLimpo = sexo.trim().toLowerCase();
        const idadeLimpo = typeof idade === "string" && idade.trim() === "" ? NaN : Number(idade);
        const porteLimpo = porte.trim().toLowerCase();
        const corLimpo = cor.trim().toLowerCase();
        const cidadeLimpo = cidade.trim().toLowerCase();
        const estadoLimpo = estado.trim().toLowerCase();

        if (nomeLimpo.length < 2 || nomeLimpo.length > 50) {
            return res.status(400).json({ erro: "O nome deve ter entre 2 e 50 caracteres." })
        }
        if (especieLimpo.length < 2 || especieLimpo.length > 50) {
            return res.status(400).json({ erro: "Selecione uma espécie válida." })
        }
        if (!Number.isInteger(idadeLimpo) || idadeLimpo < 0 || idadeLimpo > 20) {
            return res.status(400).json({ erro: "Informe uma idade entre 0 e 20 anos." })
        }

        const sql = `
        INSERT INTO dados_animais (nome_animal, especie, raca, sexo, idade, porte, cor, cidade, estado, usuario_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const resultado = await consultar(sql, [
            nomeLimpo,
            especieLimpo,
            racaLimpo,
            sexoLimpo,
            idadeLimpo,
            porteLimpo,
            corLimpo,
            cidadeLimpo,
            estadoLimpo,
            4
        ]);
        res.json({
            mensagem: "Cadastro Realizado!",
            id: resultado.insertId
        })
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ erro: "Já existe um cadastro com esses dados." })
        }
        console.error("Erro ao cadastrar animal:", erro);
        res.status(500).json({ erro: "Erro de conexão" })
    }
})


app.post("/api/auth/Cadastro", async (req, res) => {
    try{
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({ erro: "Envie os dados do cadastro." })
        }

        const {nome, email, senha} = req.body;
        if (
         
            typeof nome !== "string" ||
            typeof email !== "string" ||
            typeof senha !== "string" 

        ) {
            return res.status(400).json({ erro: "Preencha todos os campos." })
        }

        const nomeLimpo = nome.trim().toLowerCase();
        const emailLimpo = email.trim().toLowerCase();

        if (nomeLimpo.length < 2 || nomeLimpo.length > 50) {
            return res.status(400).json({ erro: "O nome deve ter entre 2 e 50 caracteres." })
        }

        const senhaHash = await bcrypt.hash(senha, 10);
        const sql = `
        INSERT INTO usuarios ( nome, email, senha_hash) VALUES (?, ?, ?)`;
        const resultado = await consultar(sql, [
            nomeLimpo,
            emailLimpo,
            senhaHash
        ]);
        res.json({
            mensagem: "Cadastro Realizado!",
            id: resultado.insertId
        })
    }catch(erro){
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ erro: "Já existe um cadastro com esses dados." })
        }
        console.error("Erro ao cadastrar usuário:", erro);
        res.status(500).json({ erro: "Erro de conexão" })
    }
})

app.post("/api/login", async (req, res) => {
    try {
        const { email, senha } = req.body || {};
        if (typeof email !== "string" || typeof senha !== "string" || !email.trim() || !senha) {
            return res.status(400).json({ erro: "Informe o email e a senha." });
        }

        const emailLimpo = email.trim().toLowerCase();
        const usuarios = await consultar(
            "SELECT id, nome, email, senha_hash FROM usuarios WHERE email = ?",
            [emailLimpo]
        );
        const usuario = usuarios[0];

        if (!usuario) {
            return res.status(401).json({ erro: "Email ou senha incorretos." });
        }

        const senhaArmazenada = usuario.senha_hash;
        const senhaValida = typeof senhaArmazenada === "string" &&
            (senhaArmazenada.startsWith("$2")
                ? await bcrypt.compare(senha, senhaArmazenada)
                : senha === senhaArmazenada);

        if (!senhaValida) {
            return res.status(401).json({ erro: "Email ou senha incorretos." });
        }

        if (!senhaArmazenada.startsWith("$2")) {
            const senhaHash = await bcrypt.hash(senha, 10);
            await consultar("UPDATE usuarios SET senha_hash = ? WHERE id = ?", [senhaHash, usuario.id]);
        }

        return res.json({
            mensagem: "Login realizado com sucesso.",
            usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }
        });
    } catch (erro) {
        console.error("Erro ao fazer login:", erro);
        return res.status(500).json({ erro: "Erro ao fazer login." });
    }
});


//admin


app.post("/admin/login", (req, res) => {
    const { usuario, senha } = req.body || {};

    if (usuario === process.env.ADMIN_USUARIO && senha === process.env.ADMIN_SENHA) {
        return res.json({ mensagem: "Login realizado :)" });
    }
    res.status(401).json({ mensagem: "Usuário ou senha incorretos" })
})

app.get("/admin/animais", async (req, res) => {
    try {
        const animais = await consultar("SELECT * FROM dados_animais");
        res.json(animais);
    } catch (erro) {
        console.error("Erro ao buscar animais:", erro);
        res.status(500).json({ mensagem: "Erro ao buscar animais" });
    }
});


app.delete("/admin/animais/:id", async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
        return res.status(400).json({mensagem: "Id inválido"});
    }
    try {
        await consultar("DELETE FROM dados_animais WHERE id = ?", [id]);
        res.json({mensagem: "Animal Excluído"});
    } catch (erro) {
        console.error("Erro ao excluir animal:", erro);
        res.status(500).json({ mensagem: "ERRO ao excluir um animal" });
    }
});

app.get("/admin/usuarios", async (req, res) => {
    try {
        const usuarios = await consultar("SELECT id, nome, email FROM usuarios")
        res.json(usuarios);
    } catch (erro) {
        console.error("Erro ao buscar usuários:", erro)
        res.status(500).json({ mensagem: "Erro ao buscar usuários"})
    }
});

app.get("/api/reserva", async (req, res) => {
    try {
        const animais = await consultar(`
            SELECT
                id,
                nome_animal AS nomeAnimal,
                especie,
                raca,
                sexo,
                idade,
                porte,
                cor,
                cidade,
                estado
            FROM dados_animais
            ORDER BY id DESC
        `);
        res.json({ animais });
    } catch (erro) {
        console.error("Erro ao buscar animais:", erro);
        res.status(500).json({ erro: "Erro ao buscar animais." });
    }
});



app.listen(3000, () => {
    console.log('Servidor rodando na porta 3000');
});
