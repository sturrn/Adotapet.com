const form = document.getElementById("cadastroForm");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nome = document.getElementById("nome").value;
    const email = document.getElementById("email").value;
    const senha = document.getElementById("senha").value;
    const senhaConfirm = document.getElementById("confirmSenha").value;
    
    if (senha === senhaConfirm) {
    try{
    await api ("/api/auth/Cadastro", "POST",{
        nome : nome,
        email : email,
        senha : senha
        
    });
    location.href = "perfil.html";
    } catch(error) {
        console.log(error.message)
    }
    } else { 
        alert("Senhas não coincidem.")
    } 
})