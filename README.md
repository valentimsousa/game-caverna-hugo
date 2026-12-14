# Caverna do Ugo

Jogo de defesa de torres pré-histórico para o browser. Os animais selvagens querem a comida da caverna. O Ugo e o clã constroem defesas onde quiserem, e os animais contornam tudo o que lhes aparece no caminho. Por isso a posição e os upgrades decidem o jogo.

![Personagens](assets/personagens.png)

## Como se joga

- Escolhe uma defesa na barra de baixo e toca numa casa do mapa.
- Os animais procuram sempre o caminho mais curto até à caverna. Com estacas e defesas fazes um labirinto que lhes alonga o caminho. Nunca podes fechar a passagem toda.
- Toca numa defesa para a melhorar (3 níveis e uma especialização à escolha), mudar o alvo (primeiro, último, mais forte, mais perto) ou vender. O painel abre em baixo, no lugar da barra de construção, sem tapar o mapa. Na fase de construção, vender devolve 100%.
- O botão **Grito** atordoa os animais perto da caverna e tem um tempo de recarga.
- Começas com 20 pedaços de carne. Cada animal que chega à caverna leva carne, e quando ela acaba perdes. Aguenta 20 ondas para ganhar.
- No fim de cada onda ganhas ossos de bónus mais 5% de juros sobre o que guardaste.
- **Onda perfeita**: se nenhum animal chegar à caverna, ganhas ossos extra. Várias seguidas valem cada vez mais.
- Com uma defesa escolhida, arrasta o dedo pelo mapa para ver como fica o caminho (`+3 casas`) antes de largar. Com estacas, arrastar põe várias seguidas.
- Uma seta verde numa defesa quer dizer que já tens ossos para a melhorar. Os animais novos aparecem marcados com **NOVO** na barra da próxima onda. Toca neles para veres uma dica.

Teclado: `espaço` começa a onda, `1` a `6` escolhem a defesa, `G` faz o Grito e `Esc` cancela.

| Animal | O que faz |
|---|---|
| Lobo | Rápido, vem em alcateia |
| Javali | Resistente, com um pouco de armadura |
| Tigre dentes-de-sabre | Salta por cima de uma estaca por vida |
| Urso das cavernas | Armadura de 50% contra lanças, flechas e pedras (o fogo ignora-a) |
| Abutre | Voa a direito por cima do labirinto. Só a Arqueira e o Ugo lhe acertam |
| Mamute | Chefe a cada 5 ondas. Parte as estacas por onde passa |

| Defesa | Custo | Especializações |
|---|---|---|
| Caçador | 50 | Lança Dupla / Lança de Fogo |
| Fogueira | 70 | Grande Fogueira / Tochas |
| Bruto das Pedras | 90 | Avalanche / Pancada |
| Arqueira | 80 | Flechas Rápidas / Flecha Certeira |
| Xamã | 100 | Ritmo / Espíritos. Dá +25% a +50% às defesas vizinhas |
| Estacas | 10 | Só bloqueiam |

## Desafios e partilha

- **Desafio do dia:** mapa, ondas e duas regras especiais tirados da data, iguais para toda a gente. Conta os dias seguidos.
- **Desafios fixos:** Sem fogo, A manada, Só o Ugo e Era do gelo (abre depois de 3 desafios do dia).
- **Jogo livre:** mapa aleatório.
- No fim de cada jogo, **Copiar resultado** gera um texto com uma grelha de quadrados por onda e um link para o mesmo mapa. Quem abre o link vê a pontuação a bater.

Formato dos links: `#d-AAAAMMDD` (desafio de um dia), `#c-semfogo` (desafio fixo) e `#s-12345` (mapa livre). Podem terminar em `-pPONTOS`.

Os recordes e a sequência de dias ficam no `localStorage` do browser. Não há servidor.

## Deploy

São só ficheiros estáticos (HTML, CSS, JS e SVG), sem build nem dependências. Qualquer alojamento estático serve:

- **GitHub Pages:** em *Settings → Pages*, escolhe *Deploy from a branch*, depois `main` e a pasta `/ (root)`.
- **Netlify / Cloudflare Pages / Vercel:** importa o repositório, deixa o comando de build vazio e usa `.` como pasta de publicação.
- **Qualquer servidor:** copia a pasta inteira para lá.

### Docker

```bash
docker compose up -d --build
```

O jogo fica em http://localhost:8082. Para parar, usa `docker compose down`.

Sem Compose:

```bash
docker build -t caverna-ugo .
docker run -d -p 8082:80 --name caverna-ugo caverna-ugo
```

A imagem usa nginx (`docker/nginx.conf`) e serve apenas os ficheiros do jogo.

Para testar localmente sem Docker:

```bash
npm start
```

Também abre com duplo clique no `index.html`, mas os links de desafio só ficam completos quando o jogo está alojado num endereço `http(s)`.

Para a pré-visualização dos links nas redes sociais, troca `assets/og.png` em `index.html` por um URL absoluto do teu domínio.

## Estrutura

```
index.html          ecrãs e diálogos
css/style.css       estilo
js/core.js          regras do jogo, sem DOM (corre em Node)
js/game.js          interface, desenho no canvas, som e partilha
js/sprites.js       sprites SVG embutidos (gerado)
assets/sprites.svg  fonte dos sprites: edita aqui e corre `npm run sprites`
assets/fonts/       Lilita One e Nunito (SIL Open Font License)
test/sim.js         testes da lógica e bots de equilíbrio
```

## Testes

```bash
npm test
```

Este comando verifica que a mesma semente dá o mesmo mapa e as mesmas ondas, e que o jogo não deixa fechar o caminho. Depois põe dois bots a jogar: um ingénuo, que perde por volta da onda 10, e um que constrói labirinto, que costuma ganhar. Serve para afinar o equilíbrio em `js/core.js`.
