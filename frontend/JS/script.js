class Animal {

    constructor(id, nomeAnimal, especie, raca, sexo, idade, porte, cor, cidade, estado, pelagem, telefone, status = false, fotoUrl = null) {

        this.id = id;
        this.nomeAnimal = nomeAnimal;
        this.especie = especie;
        this.raca = raca;
        this.sexo = sexo;
        this.idade = idade;
        this.porte = porte;
        this.cor = cor;
        this.cidade = cidade;
        this.estado = estado;
        this.pelagem = pelagem;
        this.telefone = telefone;
        this.status = status;
        this.fotoUrl = fotoUrl;
    }
}

function formatarSexo(sexo) {
    const valor = typeof sexo === "string" ? sexo.trim() : "";
    const valorNormalizado = valor.toLowerCase();

    if (valorNormalizado === "masc") {
        return "Masculino";
    }
    if (valorNormalizado === "fem") {
        return "Feminino";
    }
    return valor || "Não informado";
}

class GerenciadorAnimal {
    constructor() {
        this.lista = [];
    }
    async carregar() {

        const resposta = await buscarDados("/api/reserva");

        if (!Array.isArray(resposta.animais)) {
            throw new Error("A resposta não contém uma lista de animais.");
        }

        this.lista = resposta.animais.map(item => new Animal(

            item.id,
            item.nomeAnimal,
            item.especie,
            item.raca,
            item.sexo,
            item.idade,
            item.porte,
            item.cor,
            item.cidade,
            item.estado,
            item.pelagem,
            item.telefone,
            Boolean(Number(item.status)),
            item.fotoUrl

        ));

        this.exibir();

    }

    mudarStatus(id) {

        const animal = this.lista.find(item => item.id === id);
        return animal && animal.status ? "Adotado" : "Disponível";

    }

    exibir() {

        if (!listaAnimais) {
            return;
        }

        listaAnimais.innerHTML = "";

        if (this.lista.length === 0) {

            listaAnimais.innerHTML = "Nenhum animal cadastrado para adoção...";

        } else {

            const listadalista = document.createElement("ul");

            listadalista.classList.add("listadalista");

            this.lista.forEach(animal => {

                const cardAnimal = document.createElement("li");

                const numero = animal.telefone
                    ? animal.telefone.replace(/\D/g, "")
                    : "";

                const whatsapp = numero
                    ? (numero.startsWith("55") ? numero : "55" + numero)
                    : "";

                cardAnimal.innerHTML = `

                    <div class="carD">

                        <h1>Nome do animal: ${animal.nomeAnimal}</h1>

                        <p>Espécie: ${animal.especie}</p>

                        <p>Raça: ${animal.raca}</p>

                        <p>Sexo: ${formatarSexo(animal.sexo)}</p>

                        <p>Idade: ${animal.idade}</p>

                        <p>Porte: ${animal.porte}</p>

                        <p>Cor: ${animal.cor}</p>

                        <p>Pelagem: ${animal.pelagem || "Não informada"}</p>

                        <p>Cidade: ${animal.cidade}</p>

                        <p>Estado: ${animal.estado}</p>

                        <p>Status: ${this.mudarStatus(animal.id)}</p>

                        ${whatsapp ? `
                            <p>Telefone do responsável: <a href="tel:+${whatsapp}">+${whatsapp}</a></p>
                            <a href="tel:+${whatsapp}">
                                <button type="button">Ligar para o responsável</button>
                            </a>
                            <a href="https://wa.me/${whatsapp}"
                               target="_blank"
                               rel="noopener noreferrer">
                                <button type="button">Conversar pelo WhatsApp</button>
                            </a>
                        ` : "<p>Telefone do responsável não informado.</p>"}

                    </div>
                `;
                if (animal.fotoUrl) {
                    const foto = document.createElement("img");
                    foto.className = "foto-card-animal";
                    foto.src = animal.fotoUrl;
                    foto.alt = `Foto de ${animal.nomeAnimal}`;
                    foto.loading = "lazy";
                    cardAnimal.querySelector(".carD").prepend(foto);
                }
                listadalista.appendChild(cardAnimal);
            });
            listaAnimais.appendChild(listadalista);
        }
    }
}

const listaAnimais = document.getElementById("listaAnimais");
const formulario = document.getElementById("formulario");
const pesquisa = document.getElementById("pesquisa");
const fotoAnimal = document.getElementById("fotoAnimal");
const previewFotoAnimal = document.getElementById("previewFotoAnimal");
const gerenciador = new GerenciadorAnimal();
let urlPreviewFoto;

if (fotoAnimal && previewFotoAnimal) {
    fotoAnimal.addEventListener("change", () => {
        if (urlPreviewFoto) {
            URL.revokeObjectURL(urlPreviewFoto);
            urlPreviewFoto = undefined;
        }
        const arquivo = fotoAnimal.files[0];
        previewFotoAnimal.hidden = !arquivo;
        if (arquivo) {
            urlPreviewFoto = URL.createObjectURL(arquivo);
            previewFotoAnimal.src = urlPreviewFoto;
        } else {
            previewFotoAnimal.removeAttribute("src");
        }
    });
}

if (formulario) {

    formulario.addEventListener("submit", async function (e) {

        e.preventDefault();

        try {

            const nomeAnimal = document.getElementById("nomeAnimal").value;
            const especie = document.getElementById("especie").value;
            const raca = document.getElementById("raca").value;
            const sexo = document.getElementById("sexo").value;
            const idade = document.getElementById("idade").value;
            const porte = document.getElementById("porte").value;
            const cor = document.getElementById("cor").value;
            const cidade = document.getElementById("cidade").value;
            const estado = document.getElementById("estado").value;
            const pelagem = document.getElementById("pelagem").value;

            const dados = {

                nome: nomeAnimal,
                especie: especie,
                raca: raca,
                sexo: sexo,
                idade: idade,
                porte: porte,
                cor: cor,
                cidade: cidade,
                estado: estado,
                pelagem: pelagem
            };

            const envio = new FormData();
            Object.entries(dados).forEach(([campo, valor]) => envio.append(campo, valor));
            if (fotoAnimal && fotoAnimal.files[0]) {
                envio.append("foto", fotoAnimal.files[0]);
            }

            const resposta = await fetch("/api/animais", {

                method: "POST",

                headers: {
                    "Authorization": `Bearer ${localStorage.getItem("token") || ""}`
                },

                body: envio

            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(resultado.erro || "Erro ao cadastrar animal.");
            }

            formulario.reset();
            if (previewFotoAnimal) {
                previewFotoAnimal.hidden = true;
                previewFotoAnimal.removeAttribute("src");
            }
            if (urlPreviewFoto) {
                URL.revokeObjectURL(urlPreviewFoto);
                urlPreviewFoto = undefined;
            }

            alert("Sucesso ao cadastrar animal!");

            if (listaAnimais) {
                await gerenciador.carregar();
            }

        } catch (erro) {

            mostrarErro(erro);

        }

    });

}

const modo = document.getElementById("modoEscuro");

// O tema padrão é o claro. O escuro só entra se a pessoa escolheu (fica guardado no navegador).
if (localStorage.getItem("tema") === "escuro") {
  document.body.classList.add("escuro");
}

if (modo) {
  const atualizarTextoDoBotao = () => {
    modo.textContent = document.body.classList.contains("escuro") ? "Modo claro" : "Modo escuro";
  };

  atualizarTextoDoBotao();

  modo.addEventListener("click", () => {
    document.body.classList.toggle("escuro");
    localStorage.setItem("tema", document.body.classList.contains("escuro") ? "escuro" : "claro");
    atualizarTextoDoBotao();
  });
}



function mostrarErro(erro) {
    console.log(erro);
    window.alert(erro.message);

}


function pesquisar() {
    if (!pesquisa || !listaAnimais) {
        return;
    }

    const termo = pesquisa.value.trim().toLowerCase();
    const cards = document.querySelectorAll("#listaAnimais .listadalista li");

    gerenciador.lista.forEach((animal, i) => {

        const texto = `${animal.nomeAnimal} ${animal.estado} ${animal.especie}`.toLowerCase();

        if (cards[i]) {
            cards[i].hidden = !texto.includes(termo);
        }
    });

}

if (pesquisa) {
    pesquisa.addEventListener("input", pesquisar);

}


async function buscarDados(url) {
    const resposta = await fetch(url);
    const resultado = await resposta.json();
    if (!resposta.ok) {
        throw new Error(resultado.erro || "Erro ao buscar informações.");
    }

    return resultado;

}

if (listaAnimais) {

    gerenciador.carregar().catch(mostrarErro);

}


function configurarMenuResponsivo() {
    const header = document.querySelector("header");
    if (!header) {
        return;
    }

    if (document.querySelector("#botaoMenuResponsivo")) {
        return;
    }

    const botaoMenu = document.createElement("button");
    botaoMenu.type = "button";
    botaoMenu.id = "botaoMenuResponsivo";
    botaoMenu.className = "botao-menu-responsivo";
    botaoMenu.setAttribute("aria-label", "Abrir menu");
    botaoMenu.setAttribute("aria-controls", "modalMenuResponsivo");
    botaoMenu.setAttribute("aria-expanded", "false");
    botaoMenu.textContent = "\u2630";
    header.appendChild(botaoMenu);

    const modal = document.createElement("div");
    modal.id = "modalMenuResponsivo";
    modal.className = "modal-menu-responsivo";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Menu de navegação");
    modal.setAttribute("aria-hidden", "true");

    modal.innerHTML = `
        <div class="modal-menu-conteudo">
            <div class="modal-menu-cabecalho">
                <h2>Menu</h2>
                <button type="button" class="fechar-menu-responsivo" aria-label="Fechar menu">&times;</button>
            </div>
            <nav class="menu-modal-links" aria-label="Navegação principal"></nav>
            <div class="menu-modal-acoes"></div>
        </div>
    `;
    document.body.appendChild(modal);

    const linksContainer = modal.querySelector(".menu-modal-links");
    const actionsContainer = modal.querySelector(".menu-modal-acoes");
    const nav = header.querySelector("nav");

    if (nav) {
        nav.querySelectorAll("a").forEach(link => {
            const linkClone = link.cloneNode(true);
            linksContainer.appendChild(linkClone);
        });
    }

    const adoteLink = header.querySelector(":scope > a[href]");
    if (adoteLink) {
        const adoteClone = adoteLink.cloneNode(true);
        const button = adoteClone.querySelector("button");
        if (button) {
            button.classList.add("acao-modal-adote");
        }
        actionsContainer.appendChild(adoteClone);
    }

    const buttonTheme = document.createElement("button");
    buttonTheme.type = "button";
    buttonTheme.className = "acao-modal-tema";
    buttonTheme.textContent = modo ? modo.textContent : "Mudar tema";
    buttonTheme.addEventListener("click", () => {
        if (modo) {
            modo.click();
            buttonTheme.textContent = modo.textContent;
        }
    });
    actionsContainer.appendChild(buttonTheme);

    const abrirModal = () => {
        modal.classList.add("aberto");
        modal.setAttribute("aria-hidden", "false");
        botaoMenu.setAttribute("aria-expanded", "true");
        document.body.classList.add("menu-responsivo-aberto");
        modal.querySelector(".fechar-menu-responsivo").focus();
    };

    const fecharModal = () => {
        modal.classList.remove("aberto");
        modal.setAttribute("aria-hidden", "true");
        botaoMenu.setAttribute("aria-expanded", "false");
        document.body.classList.remove("menu-responsivo-aberto");
        botaoMenu.focus();
    };

    botaoMenu.addEventListener("click", abrirModal);
    modal.querySelector(".fechar-menu-responsivo").addEventListener("click", fecharModal);
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            fecharModal();
        }
    });

    modal.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", fecharModal);
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && modal.classList.contains("aberto")) {
            fecharModal();
        }
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 600 && modal.classList.contains("aberto")) {
            fecharModal();
        }
    });
}

configurarMenuResponsivo();


