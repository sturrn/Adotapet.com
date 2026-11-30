const express = require('express');
const mysql2 = require('mysql2/promise');
const bcrypt = require('bcrypt');
const crypto = require('node:crypto');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const bodyParser = require('body-parser');


require("dotenv").config();
const app = express();
app.set("trust proxy", 1)

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const ssl = process.env.DB_SSL_CA
    ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n"), rejectUnauthorized: true }
    : { rejectUnauthorized: true };


app.use(express.json());
app.use(bodyParser.json());

function urlApiPython(caminho) {
    const urlBase = process.env.PYTHON_API_URL ||
        (process.env.RENDER || process.env.NODE_ENV === "production"
            ? ""
            : "http://127.0.0.1:5001");
    if (!urlBase) {
        throw new Error("Configure PYTHON_API_URL com a URL do serviço Python.");
    }
    return `${urlBase.replace(/\/+$/, "")}${caminho}`;
}

const tiposImagemPermitidos = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (!tiposImagemPermitidos.has(file.mimetype)) {
            return callback(new Error("Envie uma imagem JPG, PNG, WEBP ou GIF."));
        }
        callback(null, true);
    }
});

function receberUploadImagem(campo) {
    return (req, res, next) => {
        upload.single(campo)(req, res, erro => {
            if (!erro) {
                return next();
            }
            if (erro instanceof multer.MulterError && erro.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({ erro: "A imagem deve ter no máximo 5 MB." });
            }
            if (erro.message === "Envie uma imagem JPG, PNG, WEBP ou GIF.") {
                return res.status(400).json({ erro: erro.message });
            }
            next(erro);
        });
    };
}

function cloudinaryConfigurado() {
    return Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    );
}

function enviarImagemParaCloudinary(buffer, pasta) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: pasta, resource_type: "image" },
            (erro, resultado) => {
                if (erro) {
                    return reject(erro);
                }
                if (!resultado || !resultado.secure_url) {
                    return reject(new Error("O Cloudinary não retornou a URL da imagem."));
                }
                resolve(resultado);
            }
        );
        stream.end(buffer);
    });
}

app.use(["/adminLogado.html", "/JS/adminLogado.js"], (req, res, next) => {
    if (!adminLogado(req)) {
        return res.redirect("/admin.html");
    }
    res.set("Cache-Control", "no-store");
    next();
});

app.use(express.static(require('path').join(__dirname, 'public')));

const dbConfig = mysql2.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    port: Number(process.env.DB_PORT || 3000),
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'AdotaPet',
    ssl: ssl,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0
});

async function criarBanco() {
    await dbConfig.execute(`CREATE TABLE IF NOT EXISTS usuarios(
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        nome VARCHAR(50) NOT NULL,
        email VARCHAR(254) NOT NULL UNIQUE,
        senha_hash VARCHAR(255) NOT NULL,
        PRIMARY KEY(id))ENGINE =InnoDB`)

    await dbConfig.execute(`CREATE TABLE IF NOT EXISTS dados_animais (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        nome_animal VARCHAR(50) NOT NULL,
        especie VARCHAR(50) NOT NULL,
        raca VARCHAR(100) NOT NULL,
        sexo VARCHAR(30) NOT NULL,
        idade INT UNSIGNED NOT NULL,
        porte VARCHAR(50) NOT NULL,
        cor VARCHAR(100) NOT NULL,
        cidade VARCHAR(100) NOT NULL,
        estado VARCHAR(50) NOT NULL,
        telefone VARCHAR(20),
        pelagem VARCHAR(100),
        foto_url VARCHAR(2048) NULL,
        usuario_id INT UNSIGNED NOT NULL,
        PRIMARY KEY(id),
        FOREIGN KEY(usuario_id) REFERENCES usuarios(id))ENGINE = InnoDB`)
    
}


async function consultar(consultaSql, valores = []) {
    const [resultado] = await dbConfig.execute(
        consultaSql,
        valores
    );
    return resultado;
}

let migracaoTelefoneUsuario;
async function garantirColunaTelefoneUsuario() {
    if (!migracaoTelefoneUsuario) {
        migracaoTelefoneUsuario = (async () => {
            const colunas = await consultar(
                "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'telefone'"
            );
            if (colunas.length === 0) {
                await consultar("ALTER TABLE usuarios ADD COLUMN telefone VARCHAR(20) NULL");
            }
        })().catch(erro => {
            migracaoTelefoneUsuario = undefined;
            throw erro;
        });
    }
    return migracaoTelefoneUsuario;
}

let migracaoStatusAnimal;
async function garantirColunaStatusAnimal() {
    if (!migracaoStatusAnimal) {
        migracaoStatusAnimal = (async () => {
            const colunas = await consultar(
                "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dados_animais' AND COLUMN_NAME = 'status'"
            );
            if (colunas.length === 0) {
                await consultar("ALTER TABLE dados_animais ADD COLUMN status TINYINT(1) NOT NULL DEFAULT 0");
            }
        })().catch(erro => {
            migracaoStatusAnimal = undefined;
            throw erro;
        });
    }
    return migracaoStatusAnimal;
}

let migracaoFotoAnimal;
async function garantirColunaFotoAnimal() {
    if (!migracaoFotoAnimal) {
        migracaoFotoAnimal = (async () => {
            const colunas = await consultar(
                "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dados_animais' AND COLUMN_NAME = 'foto_url'"
            );
            if (colunas.length === 0) {
                await consultar("ALTER TABLE dados_animais ADD COLUMN foto_url VARCHAR(2048) NULL");
            }
        })().catch(erro => {
            migracaoFotoAnimal = undefined;
            throw erro;
        });
    }
    return migracaoFotoAnimal;
}

function normalizarTelefone(telefone) {
    if (typeof telefone !== "string") {
        return null;
    }
    const numero = telefone.replace(/\D/g, "");
    if ((numero.length === 10 || numero.length === 11) ||
        ((numero.length === 12 || numero.length === 13) && numero.startsWith("55"))) {
        return numero;
    }
    return null;
}

function normalizarSexo(sexo) {
    if (typeof sexo !== "string") {
        return null;
    }

    const valor = sexo.trim().toLowerCase();
    if (valor === "masc" || valor === "masculino") {
        return "Masculino";
    }
    if (valor === "fem" || valor === "feminino") {
        return "Feminino";
    }
    return null;
}

function criarToken(usuarioId, segundos = 7 * 24 * 60 * 60) {
    const segredo = process.env.JWT_SECRET;
    if (!segredo) {
        throw new Error("JWT_SECRET não está configurada.");
    }

    const payload = Buffer.from(JSON.stringify({
        sub: String(usuarioId),
        exp: Math.floor(Date.now() / 1000) + segundos
    })).toString("base64url");
    const assinatura = crypto.createHmac("sha256", segredo).update(payload).digest("base64url");
    return `${payload}.${assinatura}`;
}

function lerSessao(token) {
    const segredo = process.env.JWT_SECRET;
    if (!segredo) {
        throw new Error("JWT_SECRET não está configurada.");
    }

    const partes = token.split(".");
    if (partes.length !== 2) {
        throw new Error("Token inválido.");
    }

    const assinaturaEsperada = crypto.createHmac("sha256", segredo)
        .update(partes[0])
        .digest();
    const assinaturaRecebida = Buffer.from(partes[1], "base64url");
    if (
        assinaturaRecebida.length !== assinaturaEsperada.length ||
        !crypto.timingSafeEqual(assinaturaRecebida, assinaturaEsperada)
    ) {
        throw new Error("Token inválido.");
    }

    const sessao = JSON.parse(Buffer.from(partes[0], "base64url").toString("utf8"));
    if (typeof sessao.exp !== "number" || sessao.exp <= Date.now() / 1000) {
        throw new Error("Token expirado ou inválido.");
    }
    return sessao;
}

function verificarToken(token) {
    const id = Number(lerSessao(token).sub);
    if (!Number.isInteger(id) || id < 1) {
        throw new Error("Token expirado ou inválido.");
    }
    return id;
}

const COOKIE_ADMIN = "admin_token";
const DURACAO_ADMIN = 2 * 60 * 60;
const opcoesCookieAdmin = {
    httpOnly: true,     
    sameSite: "strict", 
    secure: process.env.NODE_ENV === "production",
    path: "/"
};

function iguais(a, b) {
    const hash = valor => crypto.createHash("sha256").update(String(valor)).digest();
    return crypto.timingSafeEqual(hash(a), hash(b));
}

function lerCookie(req, nome) {
    for (const item of (req.get("cookie") || "").split(";")) {
        const [chave, ...resto] = item.trim().split("=");
        if (chave === nome) {
            return resto.join("=");
        }
    }
    return "";
}

function adminLogado(req) {
    try {
        return lerSessao(lerCookie(req, COOKIE_ADMIN)).sub === "admin";
    } catch {
        return false;
    }
}

function exigirAdmin(req, res, next) {
    if (adminLogado(req)) {
        return next();
    }
    res.status(401).json({ mensagem: "Faça login como administrador." });
}

app.post("/api/animais", receberUploadImagem("foto"), async (req, res) => {
    let fotoPublicId;
    let enviandoFoto = false;

    try {

        const autorizacao = req.get("authorization") || "";
        const correspondencia = autorizacao.match(/^Bearer\s+(.+)$/i);
        const token = correspondencia && correspondencia[1];
        if (!token) {
            return res.status(401).json({
                erro: "Faça login para cadastrar um animal."
            });
        }

        let usuarioId;
        try {
            usuarioId = verificarToken(token);
        } catch {
            return res.status(401).json({
                erro: "Sessão inválida. Faça login novamente."
            });
        }

        await garantirColunaTelefoneUsuario();
        await garantirColunaFotoAnimal();
        const usuarios = await consultar(
            "SELECT id, telefone FROM usuarios WHERE id = ?",
            [usuarioId]
        );

        if (usuarios.length === 0) {
            return res.status(401).json({
                erro: "Faça login para cadastrar um animal."
            });
        }

        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                erro: "Envie os dados do cadastro."
            });
        }

        const {
            nome,
            nomeAnimal,
            especie,
            raca,
            sexo,
            idade,
            porte,
            cor,
            cidade,
            estado,
            pelagem = ""
        } = req.body;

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
            typeof estado !== "string" ||
            typeof pelagem !== "string"
        ) {
            return res.status(400).json({
                erro: "Preencha todos os campos."
            });
        }

        const nomeLimpo = nomeInformado.trim().toLowerCase();
        const especieLimpo = especie.trim().toLowerCase();
        const racaLimpo = raca.trim().toLowerCase();
        const sexoLimpo = normalizarSexo(sexo);
        const idadeLimpo = typeof idade === "string" && idade.trim() === ""
            ? NaN : Number(idade);
        const porteLimpo = porte.trim().toLowerCase();
        const corLimpo = cor.trim().toLowerCase();
        const cidadeLimpo = cidade.trim().toLowerCase();
        const estadoLimpo = estado.trim().toLowerCase();
        const pelagemLimpa = pelagem.trim().toLowerCase();
        const telefoneLimpo = normalizarTelefone(usuarios[0].telefone);

        if (nomeLimpo.length < 2 || nomeLimpo.length > 50) {
            return res.status(400).json({
                erro: "O nome deve ter entre 2 e 50 caracteres."
            });
        }

        if (especieLimpo.length < 2 || especieLimpo.length > 50) {
            return res.status(400).json({
                erro: "Selecione uma espécie válida."
            });
        }

        if (!sexoLimpo) {
            return res.status(400).json({
                erro: "Selecione um sexo válido."
            });
        }

        if (!Number.isInteger(idadeLimpo) || idadeLimpo < 0 || idadeLimpo > 20) {
            return res.status(400).json({
                erro: "Informe uma idade entre 0 e 20 anos."
            });
        }

        if (!telefoneLimpo) {
            return res.status(400).json({
                erro: "Cadastre um telefone válido com DDD no seu perfil antes de publicar."
            });
        }

        let fotoUrl = null;
        if (req.file) {
            if (!cloudinaryConfigurado()) {
                return res.status(503).json({
                    erro: "O serviço de imagens não está configurado. Tente novamente mais tarde."
                });
            }
            enviandoFoto = true;
            const imagem = await enviarImagemParaCloudinary(req.file.buffer, "animais");
            fotoUrl = imagem.secure_url;
            fotoPublicId = imagem.public_id;
            enviandoFoto = false;
        }

        const sql = `
            INSERT INTO dados_animais
        (nome_animal, especie, raca, sexo, idade, porte, cor,
            cidade, estado, pelagem, telefone, usuario_id, foto_url)
    VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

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
            pelagemLimpa,
            telefoneLimpo,
            usuarioId,
            fotoUrl

        ]);
        fotoPublicId = undefined;

        res.json({
            mensagem: "Cadastro Realizado!",
            id: resultado.insertId,
            fotoUrl
        });

    } catch (erro) {
        if (fotoPublicId) {
            try {
                await cloudinary.uploader.destroy(fotoPublicId);
            } catch (erroRemocao) {
                console.error("Erro ao remover imagem após falha no cadastro:", erroRemocao);
            }
        }

        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                erro: "Já existe um cadastro com esses dados."
            });
        }

        console.error("Erro ao cadastrar animal:", erro);
        if (enviandoFoto) {
            return res.status(502).json({
                erro: "Não foi possível enviar a foto. Tente novamente."
            });
        }

        res.status(500).json({
            erro: "Erro de conexão"
        });

    }

});


app.post("/api/auth/Cadastro", async (req, res) => {
    try {
        await garantirColunaTelefoneUsuario();
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({ erro: "Envie os dados do cadastro." })
        }

        const { nome, email, senha, telefone } = req.body;
        if (
            typeof nome !== "string" ||
            typeof email !== "string" ||
            typeof senha !== "string" ||
            typeof telefone !== "string"

        ) {
            return res.status(400).json({ erro: "Preencha todos os campos." })
        }

        const nomeLimpo = nome.trim().toLowerCase();
        const emailLimpo = email.trim().toLowerCase();
        const telefoneLimpo = normalizarTelefone(telefone);

        if (nomeLimpo.length < 2 || nomeLimpo.length > 50) {
            return res.status(400).json({ erro: "O nome deve ter entre 2 e 50 caracteres." })
        }
        if (!telefoneLimpo) {
            return res.status(400).json({ erro: "Informe um telefone válido com DDD." });
        }

        const senhaHash = await bcrypt.hash(senha, 10);
        const sql = `
        INSERT INTO usuarios(nome, email, senha_hash, telefone) VALUES(?, ?, ?, ?)`;
        const resultado = await consultar(sql, [
            nomeLimpo,
            emailLimpo,
            senhaHash,
            telefoneLimpo
        ]);
        res.json({
            mensagem: "Cadastro Realizado!",
            id: resultado.insertId,
            token: criarToken(resultado.insertId)
        })
    } catch (erro) {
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

        const token = criarToken(usuario.id);

        return res.json({
            mensagem: "Login realizado com sucesso.",
            token,
            usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }
        });
    } catch (erro) {
        console.error("Erro ao fazer login:", erro);
        return res.status(500).json({ erro: "Erro ao fazer login." });
    }
});

app.patch("/api/animais/:id/status", exigirAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || !req.body || typeof req.body.status !== "boolean") {
        return res.status(400).json({ erro: "Dados inválidos para atualizar o status." });
    }

    try {
        await garantirColunaStatusAnimal();
        const resultado = await consultar(
            "UPDATE dados_animais SET status = ? WHERE id = ?",
            [req.body.status ? 1 : 0, id]
        );
        if (resultado.affectedRows === 0) {
            const animais = await consultar("SELECT id FROM dados_animais WHERE id = ?", [id]);
            if (animais.length === 0) {
                return res.status(404).json({ erro: "Animal não encontrado." });
            }
        }
        res.json({ mensagem: "Status atualizado." });
    } catch (erro) {
        console.error("Erro ao atualizar status do animal:", erro);
        res.status(500).json({ erro: "Erro ao atualizar o status do animal." });
    }
});

app.delete("/api/animais/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ erro: "Id inválido." });
    }

    const autorizacao = (req.get("authorization") || "").trim();
    const token = autorizacao.toLowerCase().startsWith("bearer ")
        ? autorizacao.substring("Bearer ".length).trim()
        : "";
    if (!token) {
        return res.status(401).json({ erro: "Faça login novamente." });
    }

    let usuarioId;
    try {
        usuarioId = verificarToken(token);
    } catch (erro) {
        return res.status(401).json({ erro: "Sessão inválida. Faça login novamente." });
    }

    try {
        const resultado = await consultar(
            "DELETE FROM dados_animais WHERE id = ? AND usuario_id = ?",
            [id, usuarioId]
        );
        if (resultado.affectedRows === 0) {
            return res.status(404).json({ erro: "Animal não encontrado no seu perfil." });
        }
        res.json({ mensagem: "Animal excluído." });
    } catch (erro) {
        console.error("Erro ao excluir animal:", erro);
        res.status(500).json({ erro: "Erro ao excluir o animal." });
    }
});


//admin


app.post("/admin/login", (req, res) => {
    const { usuario, senha } = req.body || {};
    const { ADMIN_USUARIO, ADMIN_SENHA } = process.env;

    const usuarioOk = typeof usuario === "string" && ADMIN_USUARIO && iguais(usuario, ADMIN_USUARIO);
    const senhaOk = typeof senha === "string" && ADMIN_SENHA && iguais(senha, ADMIN_SENHA);

    if (!usuarioOk || !senhaOk) {
        return res.status(401).json({ mensagem: "Usuário ou senha incorretos" });
    }

    try {
        res.cookie(COOKIE_ADMIN, criarToken("admin", DURACAO_ADMIN), {
            ...opcoesCookieAdmin,
            maxAge: DURACAO_ADMIN * 1000
        });
        res.json({ mensagem: "Login realizado :)" });
    } catch (erro) {
        console.error("Erro ao criar a sessão do admin:", erro);
        res.status(500).json({ mensagem: "Erro ao iniciar a sessão." });
    }
})

app.post("/admin/logout", (req, res) => {
    res.clearCookie(COOKIE_ADMIN, opcoesCookieAdmin);
    res.json({ mensagem: "Sessão encerrada." });
})

app.get("/admin/animais", exigirAdmin, async (req, res) => {
    try {
        await garantirColunaStatusAnimal();
        const animais = await consultar("SELECT * FROM dados_animais");
        res.json(animais);
    } catch (erro) {
        console.error("Erro ao buscar animais:", erro);
        res.status(500).json({ mensagem: "Erro ao buscar animais" });
    }
});

app.get("/admin/consulta/:tipo", exigirAdmin, async (req, res) => {
    const ordenacoes = {
        idade: "idade ASC",
        ordem_alfabetica: "nome_animal ASC",
        ordenados: "nome_animal DESC",
        estados: "estado ASC",
        porte: "porte ASC"
    };
    if (!Object.prototype.hasOwnProperty.call(ordenacoes, req.params.tipo)) {
        return res.status(400).json({ mensagem: "Filtro inválido." });
    }

    const ordenacao = ordenacoes[req.params.tipo];

    try {
        await garantirColunaStatusAnimal();
        const animais = await consultar(
            `SELECT * FROM dados_animais ORDER BY ${ ordenacao } `
        );
        res.json(animais);
    } catch (erro) {
        console.error("Erro ao filtrar animais:", erro);
        res.status(500).json({ mensagem: "Erro ao filtrar animais." });
    }
});


app.delete("/admin/animais/:id", exigirAdmin, async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
        return res.status(400).json({ mensagem: "Id inválido" });
    }
    try {
        await consultar("DELETE FROM dados_animais WHERE id = ?", [id]);
        res.json({ mensagem: "Animal Excluído" });
    } catch (erro) {
        console.error("Erro ao excluir animal:", erro);
        res.status(500).json({ mensagem: "ERRO ao excluir um animal" });
    }
});

app.get("/admin/usuarios", exigirAdmin, async (req, res) => {
    try {
        const usuarios = await consultar("SELECT id, nome, email FROM usuarios")
        res.json(usuarios);
    } catch (erro) {
        console.error("Erro ao buscar usuários:", erro)
        res.status(500).json({ mensagem: "Erro ao buscar usuários" })
    }
});

app.get("/api/reserva", async (req, res) => {

    try {

        await garantirColunaTelefoneUsuario();
        await garantirColunaStatusAnimal();
        await garantirColunaFotoAnimal();

        const animais = await consultar(`

    SELECT
    a.id,
        a.nome_animal AS nomeAnimal,
            a.especie,
            a.raca,
            a.sexo,
            a.idade,
            a.porte,
            a.cor,
            a.cidade,
            a.estado,
            a.pelagem,
            a.foto_url AS fotoUrl,
            COALESCE(NULLIF(u.telefone, ''), a.telefone) AS telefone,
                a.status

            FROM dados_animais a
            LEFT JOIN usuarios u ON u.id = a.usuario_id

            ORDER BY a.id DESC

        `);

        res.json({ animais });

    } catch (erro) {

        console.error("Erro ao buscar animais:", erro);

        res.status(500).json({
            erro: "Erro ao buscar animais."
        });

    }

});

app.get("/api/perfil", async (req, res) => {
    const autorizacao = req.get("authorization") || "";
    const correspondencia = autorizacao.match(/^Bearer\s+(.+)$/i);
    const token = correspondencia && correspondencia[1];
    if (!token) {
        return res.status(401).json({ erro: "Faça login novamente." });
    }

    let id;
    try {
        id = verificarToken(token);
    } catch (erro) {
        return res.status(401).json({ erro: "Sessão inválida. Faça login novamente." });
    }

    try {
        await garantirColunaTelefoneUsuario();
        await garantirColunaFotoAnimal();
        const usuarios = await consultar(
            "SELECT id, nome, email, telefone FROM usuarios WHERE id = ?",
            [id]
        );
        if (usuarios.length === 0) {
            return res.status(401).json({
                erro: "Usuário não encontrado."
            });
        }
        const animais = await consultar(
            "SELECT * FROM dados_animais WHERE usuario_id = ? ORDER BY id DESC",
            [id]
        );
        res.json({
            usuario: usuarios[0],
            animais: animais
        });
    } catch (erro) {
        console.error("Erro ao carregar perfil:", erro);
        res.status(500).json({ erro: "Erro ao carregar o perfil." });
    }
});

app.patch("/api/perfil/telefone", async (req, res) => {
    const autorizacao = req.get("authorization") || "";
    const correspondencia = autorizacao.match(/^Bearer\s+(.+)$/i);
    const token = correspondencia && correspondencia[1];
    if (!token) {
        return res.status(401).json({ erro: "Faça login novamente." });
    }

    let usuarioId;
    try {
        usuarioId = verificarToken(token);
    } catch {
        return res.status(401).json({ erro: "Sessão inválida. Faça login novamente." });
    }

    const telefone = normalizarTelefone(req.body && req.body.telefone);
    if (!telefone) {
        return res.status(400).json({ erro: "Informe um telefone válido com DDD." });
    }

    try {
        await garantirColunaTelefoneUsuario();
        await consultar("UPDATE usuarios SET telefone = ? WHERE id = ?", [telefone, usuarioId]);
        res.json({ mensagem: "Telefone atualizado.", telefone });
    } catch (erro) {
        console.error("Erro ao atualizar telefone do perfil:", erro);
        res.status(500).json({ erro: "Erro ao atualizar o telefone." });
    }
});

app.get("/api/graficos", exigirAdmin, async (req, res) => {
    try {
        await garantirColunaStatusAnimal();
        const dados_animais = await consultar(
            "SELECT nome_animal, especie, raca, sexo, idade, porte, cor, cidade, estado, telefone, status FROM dados_animais"
        );

        const resposta = await fetch(urlApiPython("/graficos"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dados_animais })
        })
        if (!resposta.ok) {
            const detalhe = await resposta.text();
            throw new Error(`O serviço Python respondeu ${resposta.status}: ${detalhe}`);
        }
        const imagem = Buffer.from(await resposta.arrayBuffer())
        res.setHeader("Content-Type", "image/png")
        res.setHeader("Content-Disposition", "inline; filename=graficos.png")
        res.send(imagem)
    } catch (erro) {
        console.error("Erro ao gerar gráficos:", erro)
        res.status(500).json({ erro: "Erro ao gerar gráficos" })
    }
})

app.post("/api/chat", async (req,res)=> {
    try{
        const {mensagem} = req.body
        if (mensagem.length > 1000){
            return res.status(400).json({erro: "mensagem muito longa"})
        }
        if(typeof mensagem != "string" || !mensagem.trim()){
            return res.status(400).json({erro: "digite uma mensagem"})
        }
        const respostaPy = await fetch(urlApiPython("/chat"), {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body :  JSON.stringify({mensagem}),
            signal : AbortSignal.timeout(10000)
        });
        const resultado = await respostaPy.json();
        if(!respostaPy.ok){
            return res.status(respostaPy.status).json(resultado)
        }
        res.json(resultado)
    } catch(erro){
        res.status(500).json({
            erro: "erro de comunicacao com o python"
        })
    }
})

app.post('/upload', receberUploadImagem("file"), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "Selecione uma imagem." });
    }
    if (!cloudinaryConfigurado()) {
        return res.status(503).json({ error: "O serviço de imagens não está configurado." });
    }
    try {
        const imagem = await enviarImagemParaCloudinary(req.file.buffer, "demo_folder");
        res.json({ url: imagem.secure_url });
    } catch (erro) {
        console.error("Erro ao enviar imagem:", erro);
        res.status(500).json({ error: "Não foi possível enviar a imagem." });
    }
});

app.get('/image/:id', (req, res) => {
  const imageUrl = cloudinary.url(`demo_folder/${req.params.id}`);
  res.json({ url: imageUrl });
});

 
const PORT = process.env.PORT || 3000;
criarBanco()
.then(() => {
   app.listen(PORT, "0.0.0.0", () => {
     console.log("Servidor rodando na porta " + PORT);
   });
})
.catch((erro) => {
   console.error("Erro ao iniciar o servidor:", erro);
   process.exit(1);
});
