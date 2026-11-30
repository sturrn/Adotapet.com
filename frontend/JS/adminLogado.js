const listaanimais = document.getElementById("listaanimais");

async function chamar(url, opcoes) {
    const resposta = await fetch(url, opcoes);
    const dados = await resposta.json().catch(() => ({}));

    if (resposta.status === 401) {
        location.replace("admin.html");
        throw new Error("Sessão expirada. Faça login novamente.");
    }
    if (!resposta.ok) {
        throw new Error(dados.mensagem || dados.erro || "Erro na requisição.");
    }
    return dados;
}

async function carregarAnimais(url = "/admin/animais") {
    try {
        mostrarAnimais(await chamar(url));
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
            `Espécie: ${animal.especie || "Não informada"}`,
            `Raça: ${animal.raca || "Não informada"}`,
            `Sexo: ${animal.sexo}`,
            animal.idade ? `Idade: ${animal.idade} anos` : "",
            animal.porte ? `Porte: ${animal.porte}` : "",
            animal.cor ? `Cor: ${animal.cor}` : "",
            animal.cidade ? `Cidade: ${animal.cidade}` : "",
            animal.estado ? `Estado: ${animal.estado}` : ""
        ].filter(Boolean).join(" | ");

        const status = document.createElement("p");

        const botaoStatus = document.createElement("button");
        botaoStatus.type = "button";
        botaoStatus.addEventListener("click", () => alterarStatus(animal, status, botaoStatus));
        atualizarStatus(animal, status, botaoStatus);

        const botaoExcluir = document.createElement("button");
        botaoExcluir.type = "button";
        botaoExcluir.className = "excluir";
        botaoExcluir.textContent = "Excluir";
        botaoExcluir.addEventListener("click", () => excluirAnimal(animal.id));

        card.append(titulo, detalhes, status, botaoStatus, botaoExcluir);
        listaanimais.appendChild(card);
    }
}

function atualizarStatus(animal, status, botao) {
    const adotado = Number(animal.status) === 1;
    status.textContent = adotado ? "🏡 Adotado" : "🐾 Disponível";
    status.className = "status " + (adotado ? "adotado" : "disponivel");
    botao.textContent = adotado ? "Marcar como disponível" : "Marcar como adotado";
}

async function alterarStatus(animal, status, botao) {
    const novoStatus = Number(animal.status) !== 1;
    botao.disabled = true;

    try {
        await chamar(`/api/animais/${animal.id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ status: novoStatus })
        });

        animal.status = novoStatus ? 1 : 0;
        atualizarStatus(animal, status, botao);
    } catch (erro) {
        alert(erro.message);
    } finally {
        botao.disabled = false;
    }
}

async function excluirAnimal(id) {
    try {
        await chamar(`/admin/animais/${id}`, { method: "DELETE" });
        alert("O animal foi excluído.");
        carregarAnimais();
    } catch (erro) {
        alert(erro.message);
    }
}

document.querySelectorAll("[data-consultas]").forEach((botao) => {
    botao.addEventListener("click", () => carregarAnimais("/admin/consulta/" + botao.dataset.consultas));
});

document.getElementById("sair").addEventListener("click", async () => {
    await fetch("/admin/logout", { method: "POST" });
    location.replace("admin.html");
});

carregarAnimais();
