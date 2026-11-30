const form = document.getElementById("login-form");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    try {
        const email = document.getElementById("email").value;
        const senha = document.getElementById("senha").value;

        const resultado = await api("/api/login", "POST", {
            email,
            senha
        });
        if (!resultado.token) {
            throw new Error("O servidor não retornou uma sessão válida.");
        }
        localStorage.setItem("token", resultado.token);
        document.getElementById("mensagem").textContent =
            resultado.mensagem;
        form.reset();
        location.href = "perfil.html";

    } catch (erro) {
        document.getElementById("mensagem").textContent =
            erro.message;
    }
});