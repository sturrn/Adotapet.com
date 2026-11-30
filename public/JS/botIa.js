const chat = document.getElementById("formChat");
const campoMensagem = document.getElementById("mensagem");
const mensagens = document.getElementById("mensagens");

if (chat && campoMensagem && mensagens) {
    function adicionarMensagem(classe, texto) {
        const mensagem = document.createElement("div");
        mensagem.className = classe;
        mensagem.textContent = texto;
        mensagens.appendChild(mensagem);
    }

    chat.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const texto = campoMensagem.value.trim();
        if (!texto) {
            return;
        }

        adicionarMensagem("msg-usuario", texto);
        campoMensagem.value = "";

        try {
            const resposta = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mensagem: texto })
            });
            const dados = await resposta.json();
            if (!resposta.ok) {
                throw new Error(dados.erro || "Não foi possível enviar a mensagem.");
            }

            adicionarMensagem("mensagem-bot", dados.resposta);
        } catch (erro) {
            adicionarMensagem(
                "mensagem-bot",
                erro.message || "Não foi possível conectar ao chatbot."
            );
        } finally {
            mensagens.scrollTop = mensagens.scrollHeight;
        }
    });
}
