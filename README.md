# Irmãos Labregos

Jogo de defesa de torres pré-histórico para o browser. Os animais selvagens querem a comida da caverna dos irmãos Labregos. O Ugo e o irmão constroem defesas onde quiserem, e os animais contornam tudo o que lhes aparece no caminho. Por isso a posição e os upgrades decidem o jogo.

![Personagens](assets/personagens.png)

## Como se joga

- **Aventura:** 15 níveis no mesmo cenário, cada um com 5 a 12 ondas. Quando passas um nível, **as tuas defesas e os ossos continuam** no nível seguinte, mais um bónus de ossos. Cada nível deixa ter mais defesas (6 no nível 1, mais 2 por nível; as estacas não contam), e o contador aparece no topo. Tens **3 vidas**: se 3 animais chegarem à caverna, recomeças o nível tal como estava quando entraste. Ganhas 1 a 3 estrelas conforme as vidas que sobram.
- Cada nível traz novidades: novas defesas, novos animais, o nível 3 das defesas (a partir do nível 3) e as especializações (a partir do nível 5). As ondas ficam mais fortes de nível para nível.
- Arrasta uma defesa da barra para o mapa, ou toca nela e depois numa casa. Enquanto arrastas, vês como fica o caminho (`+3 casas`). Com estacas, arrastar o dedo põe várias seguidas.
- Os animais procuram sempre o caminho mais curto até à caverna. Com estacas e defesas fazes um labirinto que lhes alonga o caminho. Nunca podes fechar a passagem toda. O **Fosso** vai em cima do caminho e não o bloqueia.
- Toca numa defesa para a melhorar, mudar o alvo ou vender. O painel abre em baixo, sem tapar o mapa. Cada melhoria muda a defesa e a forma de atacar: no nível 2 sobe para um palanque de madeira, no nível 3 para uma torre de pedra com coroa de penas. Na fase de construção, vender devolve 100%.
- O botão **Grito** atordoa os animais perto da caverna e tem um tempo de recarga. O Ugo também atira pedras aos animais que se aproximam.
- No fim de cada onda ganhas ossos de bónus mais 5% de juros sobre o que guardaste. **Onda perfeita** (nenhum animal passou) dá ossos extra, e várias seguidas valem cada vez mais.
- Uma seta verde numa defesa quer dizer que já tens ossos para a melhorar. Os animais novos aparecem com **NOVO** na barra da próxima onda. Toca neles para veres uma dica.

Teclado: `espaço` começa a onda, `1` a `8` escolhem a defesa, `G` faz o Grito e `Esc` cancela.

| Animal | Aparece no nível | O que faz |
|---|---|---|
| Lobo | 1 | Rápido, vem em alcateia |
| Javali | 2 | Resistente, com um pouco de armadura |
| Hiena | 3 | A mais rápida, vem em bando |
| Abutre | 4 | Voa a direito por cima do labirinto |
| Tigre dentes-de-sabre | 5 | Salta por cima de uma estaca |
| Mamute | 5 | Chefe. Parte as estacas por onde passa |
| Corvo | 6 | Bandos de voadores pequenos |
| Urso das cavernas | 7 | Armadura de 50% (o fogo ignora-a) |
| Rinoceronte-lanudo | 9 | Armadura. Quando fica ferido, carrega a correr e ignora o abrandamento |

| Defesa | Abre no nível | Custo | Níveis | Especializações |
|---|---|---|---|---|
| Caçador | 1 | 50 | Lança → lança pesada → lança que atravessa 3 | Lança Dupla / Lança de Fogo |
| Fogueira | 1 | 70 | Chamas → fogo alto com faíscas → altar com labaredas | Grande Fogueira / Tochas |
| Estacas | 1 | 10 | Só bloqueiam | |
| Fosso | 2 | 35 | Armadilha no caminho que fere e prende → mais dano → faz sangrar | Grande Buraco / Estacas Venenosas |
| Bruto das Pedras | 3 | 90 | Pedra → pedregulho gigante → parte-se em lascas | Avalanche / Pancada |
| Arqueira | 4 | 80 | Flecha → rajada de 2 → leque de 3 a 2 animais. Acerta nos voadores | Flechas Rápidas / Flecha Certeira |
| Redeira | 6 | 75 | Rede que abranda → rede de grupo → rede que prende. Acerta nos voadores | Rede Pesada / Rede Larga |
| Xamã | 8 | 100 | +25% → +40% → +60% às defesas vizinhas | Ritmo / Espíritos |

## Desafios e partilha

- **Desafio do dia:** 15 ondas com todas as defesas abertas. Mapa, ondas e duas regras especiais tirados da data, iguais para toda a gente. Conta os dias seguidos.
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

Este comando verifica que a mesma semente dá o mesmo mapa e as mesmas ondas, e que o jogo não deixa fechar o caminho. Depois põe dois bots a jogar os 15 níveis da aventura, os desafios do dia e os desafios fixos: um ingénuo, que perde a partir do nível 4, e um que constrói labirinto e melhora as defesas, que ganha os 15 níveis seguidos, com o último à justa. Serve para afinar o equilíbrio em `js/core.js`.
