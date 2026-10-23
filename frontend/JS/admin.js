const formLogin = document.getElementById("formlogin");
const login = document.getElementById("login");
const painel = document.getElementById("painel");
const mensagem = document.getElementById("mensagem");
const listaanimais = document.getElementById("listaanimais");

painel.hidden = true;

formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const usuario = document.getElementById("usuario").value;
    const senha = document.getElementById("senha").value;
    try {
        const resposta = await fetch("/admin/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({usuario, senha})
        });
        const resultado = await resposta.json()

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || "Erro :(");
        }
        mensagem.textContent = ""; 
        login.hidden = true;
        painel.hidden = false;
        await carregarAnimais();
    } catch (erro) {
        mensagem.textContent = erro.message;
    }
});

async function carregarAnimais() {
    try {
        const resposta = await fetch("/admin/animais");
        const animais = await resposta.json();

        if (!resposta.ok) {
            throw new Error(animais.mensagem || "Erro ao buscar animais.");
        }
        mostrarAnimais(animais);
    } catch (erro) {
        listaanimais.textContent = erro.message;
    }
}

function mostrarAnimais(animais) {
    listaanimais.replaceChildren();

    if (!animais.length) {
        listaanimais.textContent = "Nenhum registro";
        return;
    }

    for (const animal of animais) {
        const card = document.createElement("article");

        const titulo = document.createElement("h3");
        titulo.textContent = animal.nome_animal || animal.nome || "Animal";

        const detalhes = document.createElement("p");
        detalhes.textContent = [
            animal.especie,
            animal.raca,
            animal.sexo,
            animal.idade ? `${animal.idade} anos` : "",
            animal.porte,
            animal.cor,
            animal.cidade,
            animal.estado
        ].filter(Boolean).join(" | ");

        const botao = document.createElement("button");
        botao.textContent = "Excluir";
        botao.addEventListener("click", () => excluirAnimal(animal.id));

        card.append(titulo, detalhes, botao);
        listaanimais.appendChild(card);
    }
}

async function excluirAnimal(id) {
    try {
        const resposta = await fetch(`/admin/animais/${id}`, {
            method: "DELETE"
        });
        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.mensagem || "Erro ao excluir o animal.");
        }
        alert("O animal foi excluído.");
        carregarAnimais();
    } catch (erro) {
        alert(erro.message);
    }
}

document.querySelectorAll("[data-consultas]").forEach((botao) => {
    botao.addEventListener("click", async () => {
        try {
            const resposta = await fetch("/admin/consulta/" + botao.dataset.consultas);
            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(dados.mensagem || "Erro na consulta");
            }
            mostrarAnimais(dados);
        } catch (erro) {
            alert(erro.message);
        }
    })
})

