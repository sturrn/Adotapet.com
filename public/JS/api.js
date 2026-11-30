async function api (url, method = "GET", dados){
    const token = localStorage.getItem("token");
    const headers = dados ? {"Content-Type": "application/json"} : {};
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const resposta = await fetch(url, {
    method : method,
    headers,
    body : dados ? JSON.stringify(dados): undefined
    })
    const tipoConteudo = resposta.headers.get("content-type") || "";
    if (!tipoConteudo.includes("application/json") && !tipoConteudo.includes("+json")) {
        throw new Error("O servidor retornou uma página em vez de dados. Abra o site pelo backend em http://localhost:3000.");
    }

    const resultados = await resposta.json();

    if(!resposta.ok){
        const error = new Error(resultados.erro || resultados.error || "Erro na requisição.");
        error.status = resposta.status;
        throw error;
    }
    return resultados;
}
