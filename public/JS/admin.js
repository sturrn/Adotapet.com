const formLogin = document.getElementById("formlogin");
const mensagem = document.getElementById("mensagem");

formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    mensagem.textContent = "";

    try {
        const resposta = await fetch("/admin/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                usuario: document.getElementById("usuario").value,
                senha: document.getElementById("senha").value
            })
        });
        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.mensagem || "Erro :(");
        }
        location.href = "adminLogado.html";
    } catch (erro) {
        mensagem.textContent = erro.message;
    }
});
