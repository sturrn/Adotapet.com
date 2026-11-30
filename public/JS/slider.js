(() => {
    const carrossel = document.querySelector('.carrossel');
    const faixaSlides = document.querySelector('.slides');
    const btnAnterior = document.querySelector('.anterior');
    const btnProximo = document.querySelector('.proximo');
    const containerIndicadores = document.querySelector('.indicadores');

    if (!carrossel || !faixaSlides || !btnAnterior || !btnProximo || !containerIndicadores) {
        return;
    }

    let visiveis = 0;
    let totalSlides = 0;
    let indiceMaximo = 0;
    let indiceAtual = 0;
    let pontos = [];

    function atualizarCarrossel() {
        faixaSlides.style.transform = `translateX(-${indiceAtual * (100 / visiveis)}%)`;
        pontos.forEach((ponto, index) => {
            ponto.classList.toggle('ativo', index === indiceAtual);
        });
    }

    function mostrarEstado(mensagem) {
        const estado = document.createElement('p');
        estado.className = 'estado-carrossel';
        estado.textContent = mensagem;
        faixaSlides.replaceChildren(estado);
        faixaSlides.style.transform = 'translateX(0)';
        btnAnterior.hidden = true;
        btnProximo.hidden = true;
        containerIndicadores.replaceChildren();
    }

    function configurarControles(quantidadeSlides) {
        const visiveisCss = parseInt(
            getComputedStyle(carrossel).getPropertyValue('--visiveis'),
            10
        ) || 3;
        const novosVisiveis = Math.min(visiveisCss, quantidadeSlides);
        if (totalSlides === quantidadeSlides && visiveis === novosVisiveis) {
            return;
        }

        totalSlides = quantidadeSlides;
        visiveis = novosVisiveis;
        indiceMaximo = Math.max(totalSlides - visiveis, 0);
        indiceAtual = Math.min(indiceAtual, indiceMaximo);
        pontos = [];
        containerIndicadores.replaceChildren();

        for (let index = 0; index <= indiceMaximo; index++) {
            const ponto = document.createElement('button');
            ponto.type = 'button';
            ponto.className = 'ponto';
            ponto.setAttribute('aria-label', `Ir para a posição ${index + 1}`);
            ponto.addEventListener('click', () => {
                indiceAtual = index;
                atualizarCarrossel();
            });
            pontos.push(ponto);
            containerIndicadores.appendChild(ponto);
        }

        const temMaisSlides = indiceMaximo > 0;
        btnAnterior.hidden = !temMaisSlides;
        btnProximo.hidden = !temMaisSlides;
        atualizarCarrossel();
    }

    btnProximo.addEventListener('click', () => {
        indiceAtual = indiceAtual >= indiceMaximo ? 0 : indiceAtual + 1;
        atualizarCarrossel();
    });

    btnAnterior.addEventListener('click', () => {
        indiceAtual = indiceAtual <= 0 ? indiceMaximo : indiceAtual - 1;
        atualizarCarrossel();
    });

    window.addEventListener('resize', () => {
        if (totalSlides > 0) {
            configurarControles(totalSlides);
        }
    });

    async function carregarAnimaisRecentes() {
        try {
            const resposta = await fetch('/api/reserva');
            const resultado = await resposta.json();
            if (!resposta.ok) {
                throw new Error(resultado.erro || 'Não foi possível carregar os animais.');
            }
            if (!Array.isArray(resultado.animais)) {
                throw new Error('A resposta não contém uma lista de animais.');
            }

            const animais = resultado.animais
                .filter(animal => typeof animal.fotoUrl === 'string' && animal.fotoUrl.trim())
                .slice(0, 6);

            if (animais.length === 0) {
                mostrarEstado('Ainda não há animais cadastrados com fotos.');
                return;
            }

            const slides = animais.map(animal => {
                const slide = document.createElement('div');
                slide.className = 'slide';

                const imagem = document.createElement('img');
                imagem.src = animal.fotoUrl.trim();
                imagem.alt = animal.nomeAnimal
                    ? `Foto de ${animal.nomeAnimal}`
                    : 'Foto de animal para adoção';
                imagem.loading = 'lazy';

                slide.appendChild(imagem);
                return slide;
            });

            faixaSlides.replaceChildren(...slides);
            configurarControles(slides.length);
        } catch (erro) {
            console.error('Erro ao carregar os animais recentes do carrossel:', erro);
            mostrarEstado('Não foi possível carregar os animais recentes.');
        }
    }

    carregarAnimaisRecentes();
})();
