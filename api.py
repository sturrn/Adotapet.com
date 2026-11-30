from flask import Flask, request, send_file, jsonify
from dotenv import load_dotenv
from pathlib import Path
from io import BytesIO
from collections import Counter
import os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.metrics import accuracy_score

app = Flask(__name__)


@app.post("/graficos")
def gerar_grafico():
    dados = request.get_json(silent=True) or {}
    dados_animais = dados.get("dados_animais", [])
    if not dados_animais:
        return jsonify({"erro": "Não existem dados suficientes para gerar gráficos"}), 400

    especies = Counter(item.get("especie", "Não informado") for item in dados_animais)

    fig, axs = plt.subplots(2, 2, figsize=(21, 19))
    fig.suptitle("DASHBOARD DE DADOS", fontsize=30, fontweight="bold")
    axs[0,0].pie(
        especies.values(),
        labels=especies.keys(),
        autopct="%1.1f%%",
        startangle=90,
        textprops={"fontsize": 18}
    )
    axs[0,0].set_title("Animais cadastrados por espécie", fontsize=22)
    fig.tight_layout()

    total_animais = len(dados_animais)
    adotados = sum(1 for item in dados_animais if item.get("status") in (1, True, "1"))
    disponiveis = total_animais - adotados
    situacoes = [f"Adotados: {adotados}", f"Disponíveis: {disponiveis}"]
    quantidades = [adotados, disponiveis]
    axs[0,1].pie(
        quantidades,
        labels=situacoes,
        autopct="%1.1f%%",
        startangle=90,
        colors=["green", "orange"],
        textprops={"fontsize": 18}
    )
    axs[0,1].set_title("Status dos animais", fontsize=22)
    
    
    estados = Counter(item.get("estado", "Não informado") for item in dados_animais)

    axs[1,0].hist(estados)
    axs[1,0].set_title("Histograma Estados", fontsize=22)
    axs[1,0].set_ylim(0,50)
    axs[1,0].set_ylabel("estado", fontsize=18)
    axs[1,0].tick_params(axis="x", rotation=25, labelsize=17)
    for label in axs[1,0].get_xticklabels():
        label.set_ha("right")

    porte = [a["porte"] for a in dados_animais]
    idade = [a["idade"] for a in dados_animais]
    axs[1,1].bar(porte, idade, color="pink")
    axs[1,1].set_title("Porte dos animais", fontsize=22, fontweight="bold")
    axs[1,1].set_ylim(0,10)
    axs[1,1].set_ylabel("idade", fontsize=18)
    axs[1,1].tick_params(axis="both", labelsize=17)
    axs[1,1].tick_params(axis="x", rotation=25)
    for label in axs[1,1].get_xticklabels():
        label.set_ha("right")

    fig.tight_layout(rect=[0,0,1,0.9])
    buffer = BytesIO()
    fig.savefig(buffer, format="png", dpi=150)
    plt.close(fig)
    buffer.seek(0)
    return send_file(
        buffer,
        mimetype="image/png",
        as_attachment=False,
        download_name="graficos.png"
    )

frases = [
    #saudacao
    "oi",
    "ola tudo bem",
    "oi pode me tirar uma duvida", 
    "ola como vai", "eai tudo bem",
    "boa tarde", 
    "bom dia", 
    "boa noite", 
    "fala ai",

    # sobre o site 
        "o que é o Audota.Miau",
        "que site é esse",
        "qual a finalidade dessa plataforma",
        "para que serve esse sistema",
        "me explica o que é o Audota.Miau",
        "qual é a proposta do site",
        "o que vocês fazem aqui",
        "sobre o que é essa plataforma",

    # funcionamento
        "como funciona o Audota.Miau",
        "como funciona esse sistema",
        "como posso utilizar a plataforma",
        "como o site funciona",
        "como acontece o processo de adoção",
        "como faço para encontrar animais",
        "como funciona a busca por animais",
        "pode me explicar como usar o site",

    # funcionalidades
        "quais são as funcionalidades do site",
        "o que posso fazer nessa plataforma",
        "quais recursos estão disponíveis",
        "quais opções o sistema oferece",
        "o que tem para fazer na minha conta",
        "quais são os recursos do Audota.Miau",
        "para que servem as ferramentas do site",
        "quais funções existem nessa plataforma",

    # objetivo
        "qual é o objetivo do Audota.Miau",
        "por que esse site foi criado",
        "qual a finalidade do projeto",
        "qual é a ideia dessa plataforma",
        "o que vocês pretendem alcançar",
        "por que criaram esse sistema",
        "qual problema o site pretende resolver",
        "qual é a proposta do projeto",

    # missao
        "qual é a missão do audota.miau",
        "qual a missão de vocês",
        "o que o projeto busca promover",
        "qual é o propósito da plataforma",
        "o que vocês defendem",
        "qual a importância desse projeto",
        "o que vocês querem transformar",
        "qual é o compromisso do Audota.Miau",
    

    # cadastro de animais
        "como cadastrar um animal",
        "quero colocar um animal para adoção",
        "como faço uma publicação",
        "como adicionar um pet no site",
        "onde cadastro um animal",
        "como disponibilizar um animal para adoção",
        "quero anunciar um animal",
        "como faço para publicar um pet",
    

    # anuncios
        "onde vejo meus anúncios",
        "como visualizar minhas publicações",
        "quero ver os animais que cadastrei",
        "como encontro meus anúncios",
        "como funciona a publicação de animais",
        "posso alterar um anúncio",
        "como atualizar as informações de um animal",
        "onde ficam minhas publicações",

    # contato
        "como entro em contato com o responsável",
        "como falar com a pessoa que cadastrou o animal",
        "onde encontro o contato do anunciante",
        "como demonstrar interesse em um animal",
        "como conversar sobre uma adoção",
        "como entrar em contato pelo whatsapp",
        "como falar com quem publicou o anúncio",
        "onde encontro o telefone do responsável",

    # perfil
        "como funciona meu perfil",
        "onde vejo minhas informações",
        "como editar meus dados pessoais",
        "como atualizar meu perfil",
        "onde encontro meus dados cadastrados",
        "como alterar minhas informações",
        "para que serve meu perfil pessoal",
        "como acessar minhas informações",

    # ajuda
        "preciso de ajuda",
        "pode me ajudar a utilizar o site",
        "estou com dúvidas sobre o sistema",
        "não sei como utilizar essa plataforma",
        "como faço para encontrar uma função",
        "tenho uma dúvida sobre o Audota.Miau",
        "pode me explicar melhor",
        "como consigo ajuda",
    
        #despedida
        "tchau",
        "ate logo", 
        "ate mais", 
        "obrigado pela ajuda",
        "valeu ate mais", 
        "adeus", 
        "obrigado", 
        "tenha um ótimo dia"
]

intencoes = (
    "saudacao","saudacao","saudacao","saudacao","saudacao","saudacao","saudacao","saudacao","saudacao",

    "sobre_site","sobre_site","sobre_site","sobre_site","sobre_site","sobre_site","sobre_site","sobre_site",
    
    "funcionamento","funcionamento","funcionamento","funcionamento","funcionamento","funcionamento","funcionamento","funcionamento",

    "funcionalidades","funcionalidades","funcionalidades","funcionalidades","funcionalidades","funcionalidades", "funcionalidades", "funcionalidades",

    "objetivo","objetivo","objetivo","objetivo","objetivo","objetivo","objetivo","objetivo",

    "missao","missao","missao","missao","missao","missao","missao","missao",

    "cadastro_animal","cadastro_animal","cadastro_animal","cadastro_animal", "cadastro_animal","cadastro_animal","cadastro_animal","cadastro_animal",

    "anuncios","anuncios","anuncios","anuncios","anuncios", "anuncios","anuncios","anuncios",

    "contato","contato", "contato", "contato","contato","contato","contato","contato",

    "perfil", "perfil", "perfil","perfil","perfil","perfil","perfil","perfil",

    "ajuda","ajuda","ajuda","ajuda","ajuda","ajuda","ajuda","ajuda",

    "despedida","despedida","despedida","despedida","despedida","despedida","despedida","despedida"
    
)

if len(frases) != len(intencoes):
    raise ValueError(
        f"O conjunto de treinamento está desbalanceado: "
        f"{len(frases)} frases e {len(intencoes)} intenções."
    )

df = pd.DataFrame({"frase": frases, "intencao": intencoes})

X_treino, X_teste, y_treino, y_teste = train_test_split(
    df["frase"],
    df["intencao"],
    test_size=0.25,
    random_state=42,
    stratify=df["intencao"]
)

vetor = CountVectorizer(lowercase=True, strip_accents="unicode")
X_treino_vetorizado = vetor.fit_transform(X_treino)
X_teste_vetorizado = vetor.transform(X_teste)

modelo = MultinomialNB()
modelo.fit(X_treino_vetorizado, y_treino)

previsoes = modelo.predict(X_teste_vetorizado)
acuracia = accuracy_score(y_teste, previsoes)
print(f"Acurácia: {acuracia * 100:.2f}%")


respostas = {
    "saudacao":
        "Olá! Como posso ajudar você hoje? Você pode me perguntar sobre o funcionamento do site, cadastro de animais, publicações, perfil pessoal e contato com responsáveis.",

    "duvidas":
        "Claro! Estou aqui para ajudar. Você pode me perguntar sobre o funcionamento do site, cadastro de animais, publicações, perfil pessoal e contato com responsáveis.",    

    "despedida":
        "Até logo! Se precisar de mais informações, é só voltar. Tenha um ótimo dia!",
        
    "sobre_site":
        "O Audota.Miau.COM é uma plataforma criada para aproximar animais que precisam de um lar de pessoas interessadas em adotar. Nosso objetivo é facilitar essa conexão!",

    "funcionamento":
        "A plataforma permite visualizar animais disponíveis para adoção, conhecer suas informações e entrar em contato com os responsáveis pelos anúncios.",

    "funcionalidades":
        "No Audota.Miau.COM você pode criar seu perfil pessoal, visualizar animais cadastrados, publicar animais para adoção e consultar informações e contatos dos responsáveis.",

    "objetivo":
        "Nosso principal objetivo é facilitar o encontro entre animais que precisam de um lar e pessoas interessadas em adotar, tornando esse processo mais acessível e organizado.",

    "missao":
        "Nossa missão é incentivar a adoção responsável, dar visibilidade aos animais que precisam de um lar e ajudar a construir novas histórias entre pessoas e animais.",

    "cadastro_animal":
        "Para cadastrar um animal, acesse a área de cadastro de animais e preencha as informações solicitadas para criar sua publicação.",

    "anuncios":
        "Você pode consultar os animais que cadastrou e acompanhar suas publicações pela área correspondente da sua conta.",

    "contato":
        "Para conversar sobre um animal, acesse sua publicação e utilize as informações de contato disponibilizadas pelo responsável.",

    "perfil":
        "No seu perfil pessoal você pode visualizar suas informações e acessar os recursos disponíveis na sua conta.",

    "ajuda":
        "Claro! Posso ajudar com informações sobre o funcionamento do site, cadastro de animais, publicações, perfil pessoal e contato com responsáveis."
}


def responder(mensagem):
    entrada = vetor.transform([mensagem])
    probabilidades = modelo.predict_proba(entrada)[0]
    confianca = max(probabilidades)

    if confianca < 0.10:
        return "Desculpe, ainda não sei responder isso. Você pode perguntar sobre "

    intencao = modelo.predict(entrada)[0]
    return respostas[intencao]


@app.route("/chat", methods=["POST"])
def chat():
    try:
        dados = request.get_json(silent=True) or {}
        mensagem = dados.get("mensagem", "")

        if not isinstance(mensagem, str) or not mensagem.strip():
            return jsonify({"erro": "Digite uma mensagem."}), 400

        if len(mensagem) > 1000:
            return jsonify({"erro": "A mensagem é muito longa."}), 400

        return jsonify({"resposta": responder(mensagem.strip())}), 200

    except Exception as erro:
        app.logger.exception("Erro no chatbot: %s", erro)
        return jsonify({"erro": "Erro interno no chatbot."}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT",5001)), debug=False)