const form = document.getElementById("cadastroForm");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nome = document.getElementById("nome").value;
    const email = document.getElementById("email").value;
    const telefone = document.getElementById("telefone").value;
    const senha = document.getElementById("senha").value;
    const senhaConfirm = document.getElementById("confirmSenha").value;
    const mensagem = document.getElementById("mensagemCadastro");

    if (senha === senhaConfirm) {
        try {
            const resultado = await api("/api/auth/Cadastro", "POST", {
                nome,
                email,
                telefone,
                senha
            });
            if (!resultado.token) {
                throw new Error("O servidor não retornou uma sessão válida.");
            }
            localStorage.setItem("token", resultado.token);
            location.href = "perfil.html";
        } catch (error) {
            mensagem.textContent = error.message;
        }
    } else {
        mensagem.textContent = "Senhas não coincidem.";
    }
});