async function api (url, method = "GET", dados){
    const resposta = await fetch(url, {
    method : method,
    headers: dados ? {"Content-Type" : 'application/json'} : {},
    body : dados ? JSON.stringify(dados): undefined
    })
    const resultados = await resposta.json().catch(()=> ({}))

    if(!resposta.ok){
        const error = new Error(resultados.erro || resultados.error || "Erro na requisição.");
        error.status = resposta.status;
        throw error;
    }
    return resultados;
}
