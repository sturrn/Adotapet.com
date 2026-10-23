class Animal {
    constructor(id, nomeAnimal, especie, raca, sexo, idade, porte, cor, cidade, estado) {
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
        this.status = false;
    }
}

class GerenciadorAnimal {
    constructor() {
        this.lista = [];
    }

    async carregar() {
        const resposta = await api("/api/reserva");
        if (!Array.isArray(resposta.animais)) {
            throw new Error("A resposta do servidor não contém uma lista de animais.");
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
            item.estado
        ));
        this.exibir();
    }

    mudarStatus(id) {
        const animal = this.lista.find(item => item.id === id);
        return animal && animal.status ? "Adotado" : "Disponível";
    }

    async remover(id) {
        await api(`/admin/animais/${id}`, "DELETE");
        this.lista = this.lista.filter(animal => animal.id !== id);
        this.exibir();
    }

    async alternarStatus(id) {
        const animal = this.lista.find(item => item.id === id);
        if (!animal) {
            throw new Error("Animal não encontrado.");
        }

        animal.status = !animal.status;
        this.exibir();
    }

    exibir() {
        if (!listaAnimais) {
            return;
        }

        listaAnimais.innerHTML = ``;
        if (this.lista.length === 0) {
            listaAnimais.innerHTML = "Nenhum animal cadastrado para adoção..."
        } else {
            const listadalista = document.createElement("ul");
            listadalista.classList.add("listadalista");
            this.lista.forEach(animal => {
                const cardAnimal = document.createElement("li");
                cardAnimal.innerHTML = `
                <div class="carD">
                <h1>Nome do animal: ${animal.nomeAnimal}</h1>
                <p>Especie: ${animal.especie}</p>
                <p>Raça: ${animal.raca}</p>
                <p>Sexo: ${animal.sexo}</p>
                <p>Idade: ${animal.idade}</p>
                <p>Porte: ${animal.porte}</p>
                <p>Cor: ${animal.cor}</p>
                <p>Cidade: ${animal.cidade}</p>
                <p>Estado: ${animal.estado}</p>
                <p>Status: ${this.mudarStatus(animal.id)}</p>
                <button class="buttonCard" data-id="${animal.id}" data-acao="remover">Remover</button>
                <button class="buttonCard" data-id="${animal.id}" data-acao="status">${animal.status ? "Adotado" : "Adotar"}</button>
                </div>
            `
                listadalista.appendChild(cardAnimal);
            });
            listaAnimais.appendChild(listadalista);
        }
    }
}


const listaAnimais = document.getElementById("listaAnimais");
const formulario = document.getElementById("formulario");
const pesquisa = document.getElementById("pesquisa");

const gerenciador = new GerenciadorAnimal();
if (formulario) {

    formulario.addEventListener("submit", async function (e) {



        try {
            e.preventDefault();
            const nomeAnimal = document.getElementById("nomeAnimal").value;
            const especie = document.getElementById("especie").value;
            const raca = document.getElementById("raca").value;
            const sexo = document.getElementById("sexo").value;
            const idade = document.getElementById("idade").value;
            const porte = document.getElementById("porte").value;
            const cor = document.getElementById("cor").value;
            const cidade = document.getElementById("cidade").value;
            const estado = document.getElementById("estado").value;

            const dados = {
                nome: nomeAnimal,
                especie: especie,
                raca: raca,
                sexo: sexo,
                idade: idade,
                porte: porte,
                cor: cor,
                cidade: cidade,
                estado: estado
            };

            const resposta = await fetch("/api/animais", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(dados)
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(resultado.erro || "Erro ao cadastrar animal.");
            }

            formulario.reset();
            alert("Sucesso ao cadastrar animal");

        } catch (erro) {
            mostrarErro(erro);
        }

    });
}

const modo = document.getElementById("modoEscuro");

if (modo) {
    modo.addEventListener("click", () => {
        document.body.classList.toggle("claro");

        if (document.body.classList.contains("claro")) {
            modo.textContent = " Modo escuro";
        } else {
            modo.textContent = "Modo claro";
        }
    });
}

function mostrarErro(erro) {
    console.log(erro);
    window.alert(erro.message);
}

if (listaAnimais) {
    listaAnimais.addEventListener("click", function (e) {
        const botaoAnimal = e.target.closest("button");
        if (!botaoAnimal) {
            return;
        }

        const id = Number(botaoAnimal.dataset.id);
        const acao = botaoAnimal.dataset.acao;

        if (acao === "remover") {
            gerenciador.remover(id).catch(mostrarErro);
        }

        if (acao === "status") {
            gerenciador.alternarStatus(id).catch(mostrarErro);
        }
    });
}

function pesquisar() {
    if (!pesquisa || !listaAnimais)
        return;

    const termo = pesquisa.value.trim().toLowerCase();
    const cards = document.querySelectorAll("#listaAnimais .listadalista li");

    gerenciador.lista.forEach((animal, i) => {
        const texto = `${animal.nomeAnimal} ${animal.estado} ${animal.especie}`.toLowerCase();
        cards[i].hidden = !texto.includes(termo);
    });
}

if (pesquisa) {
    pesquisa.addEventListener("input", pesquisar);
}

if (listaAnimais) {
    gerenciador.carregar().catch(mostrarErro);
}

async function carregar() {
    const listaAnimais = document.getElementById("listaAnimais");

    const resposta = await api("/api/reserva");
    listaAnimais.innerHTML = "";
    if(resposta.animais.length === 0) {
        lista.innerHTML = "<p>Nenhuma animal encontrado.</p>"
        return
    } else {
        listaAnimais.innerHTML = "";
        for (const item of resposta.animais) {
            const x = document.createElement("article")
            x.className = "itemReserva";
            x.className = `<p>${item.nomeAnimal} -- ${item.idade} -- ${item.especie} 
            -- ${item.raca} -- ${item.sexo} -- ${item.porte} -- ${item.cor} -- ${item.pelagem}
            -- ${item.cidade} -- ${item.estado} </p>`
            listaAnimais.appendChild(x)
        }
    }
}


//verificacao de dados inseridos
// arrumar css e diminuir o tamanho
// arrumar botoes e nav  