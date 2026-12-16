# Labregos

Jogo de defesa de torres pré-histórico para o browser. Os animais selvagens querem a comida da caverna de dois irmãos. Escolhes jogar com o **Francisco** ou a **Alice**, os dois irmãos, e constróis defesas onde quiseres, e os animais contornam tudo o que lhes aparece no caminho. Por isso a posição e os upgrades decidem o jogo.

![Labregos](assets/og.png)

## Como se joga

- **Ameaças especiais:** a partir do nível 3, alguns ataques trazem uma ameaça, cada vez mais frequente, que aparece na barra do próximo ataque (toca para ver a dica). **Couraça**: animais blindados, as lanças, flechas e o Fosso fazem pouco, por isso precisas de fogo, redes e defesas melhoradas. **Pressa**: muito rápidos, pede Fogueiras e Redeiras a abrandar. **Gigantes**: poucos mas enormes, pede muito dano num só alvo. **Manada**: muitos e mais fracos, pede dano em área. **Céu escuro**: bandos de aves, pede Arqueiras e Redeiras. Ter só um tipo de defesa, ou defesas sem melhorias, deixa de chegar.
- **Herói:** o Francisco atira pedradas mais fortes (+35% de dano); a Alice atira pedras mais depressa e mais longe. O herói fica à porta da caverna e acerta em tudo o que se aproxima, também nos animais que voam. A escolha fica guardada e aparece no top 10. Só o herói escolhido aparece no jogo e no menu. Cada um tem a sua animação: o Francisco respira fundo e balança o braço ao atirar; a Alice saltita e roda a pedra antes de atirar.
- **Defesas que se estragam:** os animais mordem as defesas por onde passam (os mais fortes mordem com mais força). Uma defesa ferida trabalha mais devagar e, partida, deixa de funcionar e fumega até a reparares. Toca nela para ver a vida e **Reparar**, ou usa o botão **Reparar** junto à caverna para consertar tudo de uma vez (primeiro as partidas). Melhorar uma defesa também lhe dá mais vida. Animais atordoados (Fosso, Redeira, Pancada, Grito) não mordem. Em terra, os animais só mordem o que está mesmo ao lado deles: **uma defesa atrás de uma barreira de estacas fica protegida** e são as estacas que levam as dentadas (mais fracas, e as estacas aguentam muito). Estacas que chegam ao fim desfazem-se e o caminho abre, por isso repara-as também (custam pouco). As aves voam por cima das barreiras e descem sobre qualquer defesa. No modo infinito as mordidas doem cada vez mais.
- **Labirinto:** cada casa que um animal anda a mais do que o caminho mais curto do mapa cansa-o: fica 2,5% mais lento e leva 2,5% mais dano, até 40% (as aves não se cansam). Além disso, no fim de cada ataque ganhas 1 osso (até 30) e 10 pontos por cada casa que o caminho tem a mais.
- **Pontos guardados:** no modo infinito, sair a meio ou recomeçar também conta para o top 10. Se a app for fechada a meio, os pontos são enviados da próxima vez que abrires o jogo.
- **Tudo recuperado:** no modo infinito, ao chegar aos níveis 4, 8, 12…, todas as defesas ficam reparadas de graça (as partidas também) e recuperas as vidas todas. Além disso, a partir do 3.º ataque há 5% de sorte, no fim de cada ataque, de a xamã passar e fazer o mesmo (só quando há estragos). No desafio do dia a sorte é igual para todos.
- **Animais errantes:** alguns lobos, javalis, hienas, ursos e rinocerontes (marcados com **?**) saem do caminho mais curto e andam ao calhas, por isso passam junto de defesas que estavam longe do caminho. No modo infinito há mais animais e mais errantes à medida que as ondas avançam.
- **Chefes:** no modo infinito vem um chefe a cada 6 ataques, sempre no fim do ataque, com coroa, brilho vermelho e uma barra de vida no topo do mapa. Se chegar à caverna tira **2 vidas**. Cada um tem a sua mecânica: **Rasga-Tudo** (ataque 6), um javali gigante que morde defesas a 2 casas, até por cima das barreiras; **Mãe-Ursa** (ataque 12), com pele muito grossa, que chama 3 crias quando chega a 2/3 e a 1/3 da vida; **Abutre-rei** (ataque 18), que voa por cima de tudo e chama bandos de corvos; **Tigre-rei** (ataque 24), que salta todas as estacas; e o **Mamute** (ataque 30), que as parte. Depois o ciclo repete-se com dois chefes de cada vez, e assim por diante. Atordoar um chefe dura metade do tempo. O próximo ataque mostra o chefe com a etiqueta CHEFE, e as missões do dia podem pedir para derrotar chefes.
- **Cada defesa tem o seu papel:** os animais com **pele grossa** (javali, tigre, urso, rinoceronte, chefes e a ameaça Couraça) descontam um valor fixo a cada golpe. Flechas pequenas quase não entram (aparece "Tink!"), enquanto o fogo (que ignora a pele) e os golpes fortes do Bruto, do Fosso e das lanças pesadas entram bem. As Arqueiras continuam as melhores contra aves e bandos ligeiros. O painel de cada defesa diz contra o que é boa.
- **Tribo variada:** cada tipo diferente de defesa a funcionar dá **+6% de dano a todas**, até +36% com 7 tipos. Os botões dos tipos que ainda não tens mostram "+6%", e aparece um aviso quando juntas um tipo novo.
- **Desafiar um amigo:** no fim de uma partida do modo infinito, o botão **Desafiar um amigo** cria uma mensagem com o teu ataque, os teus pontos e o teu herói, e um link (por exemplo `…#i-12345-p23450-o18-nJoao`). Partilha-a ou copia-a para enviar no WhatsApp. Quem abre o link vê no menu o cartão "Desafio de Joao", joga o mesmo mapa com os mesmos ataques e tem no canto do mapa os pontos a bater (fica verde quando os passa). No fim aparece se ganhou e por quantos pontos, e pode desafiar de volta. No jogo publicado no Claude o link é o do artifact, que o amigo só abre se o jogo estiver partilhado com ele. Na versão Docker é o endereço do teu servidor.
- **Poderes do herói:** cada herói tem um poder ativo, no botão azul ao lado do Grito (ou tecla P). Toca no botão e depois no mapa, onde queres que caia (um círculo mostra a zona). **Francisco — Pedregulho**: um pedregulho enorme que esmaga tudo numa zona, atordoa 1,6 s e parte-se em lascas (recarrega em 32 s). **Alice — Chuva de pedras**: 14 pedras a cair do céu numa zona larga, que acertam também nas aves (recarrega em 28 s). A força cresce com o nível e com o Braço forte. A carta Força dos antigos recarrega o poder mais depressa, e as missões do dia podem pedir para o usar.
- **Clima:** no modo infinito, a partir do nível 2 o tempo pode mudar a cada nível e muda as regras. **Chuva**: as fogueiras ficam com 40% da força e a lama abranda os animais 10%. **Neve**: animais 20% mais lentos, defesas 15% mais lentas a disparar, fogueiras +30%. **Seca**: fogueiras +50%, mas os animais vêm 15% mais rápidos e mordem +25%. **Trovoada**: caem relâmpagos ao calhas que ferem muito os animais e também as defesas onde caem. O tempo atual aparece na barra do próximo ataque (toca para ver o efeito) e na janela das cartas.
- **Dentes de mamute e melhorias permanentes:** no fim de cada partida ganhas dentes de mamute (no modo infinito, um por ataque e mais 2 por nível). No menu, em **Melhorias**, trocas os dentes por melhorias que ficam para sempre: Bolsa de ossos (+30 ossos no início), Braço forte (+12% de dano do herói), Madeira dura (+10% de vida das defesas), Mãos habilidosas (reparar −10%), Caçador de ossos (+5% de ossos por animal), Pulmões de mamute (Grito 2 s mais rápido), cada uma até 5 vezes, e Despensa cheia (+1 vida). Um ponto vermelho no botão avisa quando já dá para comprar.
- **Cartas:** no modo infinito, a cada nível novo o jogo para e escolhes 1 de 3 cartas que ficam até ao fim da partida: reforços para um tipo de defesa (Lanças afiadas, Brasas vivas, Aljava cheia, Estacas com espinhos, Muralha…), Peles grossas (−25% de dano nas defesas), Oficina (reparar −40%), Herói lendário, Carne fresca (+1 vida), Saco de ossos e outras. Só aparecem cartas de defesas que já abriram. A pausa mostra as cartas que tens.
- **Missões do dia:** 3 missões por dia, iguais para todos, que se somam entre partidas (derrotar animais, reparar, melhorar, ataques perfeitos, chegar a um ataque ou nível, usar o Grito, escolher cartas, jogar partidas…). Cada uma dá 10, 15 ou 25 dentes. Aparecem no menu com a barra de progresso e mudam à meia-noite.
- **Festejo:** ao subir de nível (e ao ganhar), o herói festeja com música: o Francisco come uma perna de carne ("Nham!") e a Alice dança no meio das notas.
- **Sons das ameaças:** cada ameaça tem o seu som quando o ataque começa (e ao tocar na etiqueta): clangores de metal na Couraça, um assobio a subir na Pressa, estrondos graves nos Gigantes, cascos a galope na Manada e gritos de aves no Céu escuro.
- **Modo infinito:** ao abrir, escolhes o herói, escreves o teu nome e vês o **top 10** dos jogadores. Os ataques nunca acabam e o jogo não para entre níveis: a cada 4 ataques sobes de nível, abrem defesas e animais novos, podes ter mais defesas (6 no nível 1, mais 2 por nível até ao nível 6 e depois mais 1 por nível; as estacas não contam), ganhas ossos e recuperas uma vida. Os animais ficam cada vez mais fortes e numerosos, e cada um vale menos ossos. A partir do ataque 16 ficam 4,5% mais resistentes a cada ataque, sem limite, por isso o jogo acaba sempre por apertar. Tens **3 vidas**: quando 3 animais chegam à caverna, o jogo acaba e a pontuação entra no top 10.
- O que abre por nível: Fosso e Javali no 2, Bruto, Hiena e o nível 3 das defesas no 3, Arqueira e Abutre no 4, Tigre e especializações no 5, Redeira e Corvo no 6, Urso no 7, Xamã no 8, Rinoceronte no 9. A partir do ataque 20 aparecem mamutes a cada 10 ondas.
- Há ainda o **desafio do dia**, desafios fixos e o **jogo livre** (15 ataques).
- Arrasta uma defesa da barra para o mapa, ou toca nela e depois numa casa. Enquanto arrastas, vês como fica o caminho (`+3 casas`). Com estacas, arrastar o dedo põe várias seguidas.
- Os animais procuram sempre o caminho mais curto até à caverna. Com estacas e defesas fazes um labirinto que lhes alonga o caminho. Nunca podes fechar a passagem toda. O **Fosso** vai em cima do caminho e não o bloqueia.
- Toca numa defesa para a melhorar, mudar o alvo ou vender. O painel abre em baixo, sem tapar o mapa. Cada melhoria muda a defesa e a forma de atacar: no nível 2 sobe para um palanque de madeira, no nível 3 para uma torre de pedra com coroa de penas. Na fase de construção, vender devolve 100%.
- O botão **Grito** atordoa os animais perto da caverna e tem um tempo de recarga. O teu herói também atira pedras aos animais que se aproximam.
- No fim de cada ataque ganhas ossos de bónus mais 5% de juros sobre o que guardaste. **Ataque perfeito** (nenhum animal passou) dá ossos extra, e várias seguidas valem cada vez mais.
- Uma seta verde numa defesa quer dizer que já tens ossos para a melhorar. Os animais novos aparecem com **NOVO** na barra do próximo ataque. Toca neles para veres uma dica.

Depois do primeiro ataque, os seguintes começam sozinhos após 8 segundos de pausa (o botão mostra a contagem; toca nele para não esperar). Teclado: `espaço` chama o ataque, `1` a `8` escolhem a defesa, `G` faz o Grito e `Esc` cancela.

| Animal | Aparece no nível (modo infinito) | O que faz |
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

| Defesa | Abre no nível (modo infinito) | Custo | Níveis | Especializações |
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

- **Desafio do dia:** 15 ataques com todas as defesas abertas. Mapa, ataques e duas regras especiais tirados da data, iguais para toda a gente. Conta os dias seguidos.
- **Desafios fixos:** Sem fogo, A manada, Só o herói e Era do gelo (abre depois de 3 desafios do dia).
- **Jogo livre:** mapa aleatório.
- No fim de cada jogo, **Copiar resultado** gera um texto com uma grelha de quadrados por ataque e um link para o mesmo mapa. Quem abre o link vê a pontuação a bater.

Formato dos links: `#d-AAAAMMDD` (desafio de um dia), `#c-semfogo` (desafio fixo) e `#s-12345` (mapa livre). Podem terminar em `-pPONTOS`.

Os recordes e a sequência de dias ficam no `localStorage` do browser. Não há servidor.

## Instalar no telemóvel (Android)

O jogo é uma app web instalável (PWA): tem manifesto, ícones e um service worker que o guarda para abrir sem rede (o placar continua a precisar de rede).

1. Abre o jogo no Chrome do telemóvel, num endereço **HTTPS** (ou `localhost`).
2. Toca em **Instalar no telemóvel** (em Ajuda) ou no menu ⋮ → **Instalar aplicação**.
3. O ícone da fogueira aparece no ecrã inicial e o jogo abre em ecrã inteiro.

Em `http://` simples na rede de casa (por exemplo `http://192.168.1.10:8082`) o Chrome só cria um atalho e não guarda o jogo offline. Para instalar a sério, põe o servidor atrás de HTTPS: Cloudflare Tunnel, Caddy como proxy reverso, ou GitHub Pages (aí o placar fica só local). Dentro do artifact em claude.ai não dá para instalar.

## Recordes e top 10 partilhado

Em **Recordes** vês o top 10 de todos os jogadores e os teus melhores resultados neste telemóvel.

### Top 10 partilhado no Supabase (recomendado)

Assim o Docker, o GitHub Pages e qualquer telemóvel veem o mesmo top 10, sem precisar do servidor de casa ligado.

1. Cria uma conta e um projeto grátis em [supabase.com](https://supabase.com).
2. No projeto, abre **SQL Editor**, cola o conteúdo de [`supabase/placar.sql`](supabase/placar.sql) e carrega em **Run**.
3. Em **Project Settings → API**, copia o **Project URL** e a chave **publishable** (ou **anon**). Esta chave é pública de propósito: só deixa ler o top 10 e usar as funções do jogo (criar conta, entrar, enviar resultado), que validam os dados. As tabelas das contas não se leem de fora.
4. Põe os dois valores no `index.html`:

```html
<meta name="labregos:supabase-url" content="https://abcd1234.supabase.co">
<meta name="labregos:supabase-key" content="sb_publishable_...">
```

**Contas:** com o Supabase ligado, é preciso entrar para jogar. Cada jogador cria uma conta com utilizador e palavra-passe (sem email, nada a configurar no Supabase). O utilizador tem de ser único (3 a 20 letras minúsculas, números, `.`, `_` ou `-`). O nome que aparece no top 10 também é único (maiúsculas e acentos não contam), muda-se em **Conta** e funciona em qualquer telemóvel, PC ou browser. As palavras-passe ficam guardadas cifradas (bcrypt) na tabela `contas`. Um resultado do top 10 de antes das contas fica para a primeira conta que escolher esse nome.

Palavra-passe esquecida: no **SQL Editor** do Supabase corre

```sql
update contas set senha = extensions.crypt('nova-senha', extensions.gen_salt('bf')) where utilizador = 'ze';
```

Para apagar uma conta ou um resultado, usa o **Table Editor** (tabelas `contas` e `placar`).

No plano grátis, o Supabase pausa o projeto ao fim de uma semana sem visitas; volta a ligá-lo no painel. Sem estas etiquetas, o jogo usa o placar do servidor Docker.

### Top 10 no servidor Docker

O top 10 do servidor Docker (`/api/placar`). O GitHub Pages só o vê se o servidor estiver num endereço **HTTPS público** (por exemplo com um Cloudflare Tunnel); nesse caso põe no `index.html`:

```html
<meta name="labregos:placar" content="https://placar.o-teu-dominio.pt/api/placar">
```

O servidor já responde a pedidos de outros endereços (CORS). Sem esta etiqueta, o jogo usa o placar do próprio endereço e, se não houver, guarda o top 10 só no telemóvel.

## Deploy

São só ficheiros estáticos (HTML, CSS, JS e SVG), sem build nem dependências. Qualquer alojamento estático serve:

- **GitHub Pages:** em *Settings → Pages*, escolhe *Deploy from a branch*, depois `main` e a pasta `/ (root)`.
- **Netlify / Cloudflare Pages / Vercel:** importa o repositório, deixa o comando de build vazio e usa `.` como pasta de publicação.
- **Qualquer servidor:** copia a pasta inteira para lá.

### Docker (com top 10 partilhado)

```bash
docker compose up -d --build
```

O jogo fica em http://localhost:8082. Para parar, usa `docker compose down`.

A imagem corre `server.js` em Node, sem dependências. Serve os ficheiros do jogo e guarda o top 10 em `/data/placar.json`, num volume do Docker (`placar`), por isso o placar não se perde quando atualizas a imagem. Todos os jogadores que usam esse endereço partilham o mesmo top 10. Cada nome fica só com o seu melhor resultado.

Sem Compose:

```bash
docker build -t labregos .
docker run -d -p 8082:8080 -v placar:/data --name labregos labregos
```

Para testar localmente sem Docker (precisa de Node):

```bash
npm start
```

O jogo abre em http://localhost:8080 com o top 10 guardado na pasta `data/`. Num alojamento só de ficheiros estáticos, ou com duplo clique no `index.html`, o jogo funciona na mesma, mas o top 10 fica só nesse dispositivo. Como artifact no Claude, o top 10 fica na base de dados do artifact.

O placar do Docker não tem contas nem verificação de batota: serve para jogar entre amigos.

Para a pré-visualização dos links nas redes sociais, troca `assets/og.png` em `index.html` por um URL absoluto do teu domínio.

## Estrutura

```
index.html          ecrãs e diálogos
server.js           servidor do jogo e do top 10 (Node, sem dependências)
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

Este comando verifica que a mesma semente dá o mesmo mapa e os mesmos ataques, e que o jogo não deixa fechar o caminho. Depois põe dois bots a jogar os desafios do dia, os desafios fixos e o modo infinito: um ingénuo, que cai por volta do ataque 14, e um que constrói labirinto e melhora as defesas, que chega perto do ataque 60. Serve para afinar o equilíbrio em `js/core.js`.
