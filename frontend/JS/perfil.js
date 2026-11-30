async function carregarPerfil() {
    try {
        const resposta = await api("/api/perfil");
        const usuario = resposta.usuario;
        const animais = resposta.animais;
        document.getElementById("nomeUsuario").textContent = usuario.nome;
        document.getElementById("emailUsuario").textContent = usuario.email;
        document.getElementById("telefoneAtual").textContent = usuario.telefone
            ? `Telefone de contato: ${usuario.telefone}`
            : "Telefone de contato ainda não informado.";
        document.getElementById("telefoneUsuario").value = usuario.telefone || "";
        document.getElementById("fotoPerfil").textContent = "👤";
        document.getElementById("totalAnimais").textContent =
            animais.length;
        const lista = document.getElementById("listaAnimais");
        lista.innerHTML = "";
        if (animais.length === 0) {
            lista.innerHTML = "<p>Você ainda não cadastrou animais.</p>";
            return;
        }
        animais.forEach(animal => {
            const card = document.createElement("div");
            card.className = "animal-perfil";
            const titulo = document.createElement("h3");
            titulo.textContent = animal.nome_animal;
            card.appendChild(titulo);

            if (animal.foto_url) {
                const foto = document.createElement("img");
                foto.className = "foto-card-animal";
                foto.src = animal.foto_url;
                foto.alt = `Foto de ${animal.nome_animal}`;
                foto.loading = "lazy";
                card.prepend(foto);
            }

            const detalhes = [
                ["Espécie", animal.especie],
                ["Raça", animal.raca],
                ["Sexo", animal.sexo || "Não informado"],
                ["Idade", animal.idade],
                ["Cidade", animal.cidade],
                ["Status", Number(animal.status) === 1 ? "Adotado" : "Disponível"]
            ];
            detalhes.forEach(([rotulo, valor]) => {
                const paragrafo = document.createElement("p");
                paragrafo.textContent = `${rotulo}: ${valor}`;
                card.appendChild(paragrafo);
            });

            const botaoExcluir = document.createElement("button");
            botaoExcluir.type = "button";
            botaoExcluir.className = "excluir-animal";
            botaoExcluir.dataset.id = animal.id;
            botaoExcluir.textContent = "Excluir animal";
            card.appendChild(botaoExcluir);

            lista.appendChild(card);
        });

    } catch (erro) {
        if (erro.status === 401) {
            window.location.href = "login.html";
        } else {
            alert(erro.message);
        }
    }
}

document.getElementById("telefoneForm").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const mensagem = document.getElementById("mensagemTelefone");
    const botao = evento.currentTarget.querySelector("button[type='submit']");
    botao.disabled = true;
    mensagem.textContent = "";
    try {
        await api("/api/perfil/telefone", "PATCH", {
            telefone: document.getElementById("telefoneUsuario").value
        });
        await carregarPerfil();
        mensagem.textContent = "Telefone atualizado.";
    } catch (erro) {
        if (erro.status === 401) {
            window.location.href = "login.html";
        } else {
            mensagem.textContent = erro.message;
        }
    } finally {
        botao.disabled = false;
    }
});

document.getElementById("listaAnimais").addEventListener("click", async (evento) => {
    const botao = evento.target.closest(".excluir-animal");
    if (!botao || !window.confirm("Tem certeza que deseja excluir este animal?")) {
        return;
    }

    botao.disabled = true;
    try {
        await api(`/api/animais/${botao.dataset.id}`, "DELETE");
        await carregarPerfil();
    } catch (erro) {
        if (erro.status === 401) {
            window.location.href = "login.html";
        } else {
            alert(erro.message);
            botao.disabled = false;
        }
    }
});

document.getElementById("sairConta").addEventListener("click", async () => {
    localStorage.removeItem("token");
    window.location.href = "login.html";
});

carregarPerfil();