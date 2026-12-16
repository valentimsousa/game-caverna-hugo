-- Labregos: top 10 partilhado no Supabase, com contas de jogador (utilizador + palavra-passe, sem email).
-- Cola tudo no SQL Editor do teu projeto Supabase e carrega em Run. Podes correr outra vez sem problema.

create table if not exists public.placar (
  chave  text primary key,          -- nome em minúsculas: cada nome fica só com o seu melhor resultado
  nome   text   not null,
  heroi  text   not null default 'hugo',
  pontos integer not null,
  onda   integer not null,
  nivel  integer not null default 1,
  at     bigint  not null
);
create index if not exists placar_ordem on public.placar (pontos desc, at asc);

-- qualquer pessoa pode ler o top; ninguém escreve diretamente na tabela
alter table public.placar enable row level security;
drop policy if exists "ler placar" on public.placar;
create policy "ler placar" on public.placar for select to anon, authenticated using (true);
revoke insert, update, delete on public.placar from anon, authenticated;
grant select on public.placar to anon, authenticated;

-- nomes reservados por telemóvel (de antes das contas): servem para cada um herdar os seus resultados antigos
-- ao criar a conta com o mesmo nome no mesmo telemóvel. Só fica o resumo (sha256) do segredo do telemóvel.

create table if not exists public.nomes (
  chave text primary key,          -- nome em minúsculas
  nome  text   not null,
  dono  text   not null,           -- sha256 do segredo do telemóvel
  at    bigint not null
);
alter table public.nomes enable row level security;
revoke all on public.nomes from anon, authenticated;   -- ninguém lê nem escreve diretamente

-- nome limpo (até 16 caracteres) e a sua chave em minúsculas
create or replace function public.nome_limpo(p text) returns text language sql immutable as $$
  select left(btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9À-ÖØ-öø-ÿ ._!?''-]', '', 'g'), '\s+', ' ', 'g')), 16)
$$;
create or replace function public.chave_nome(p text) returns text language sql immutable as $$
  select lower(translate(public.nome_limpo(p), 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ', 'áàâãäéèêëíìîïóòôõöúùûüçñ'))
$$;

-- ---------- contas de jogador: utilizador + palavra-passe (guardada cifrada com bcrypt) ----------
create extension if not exists pgcrypto with schema extensions;

-- limpa a versão anterior (contas do Supabase Auth), se existir
drop function if exists public.guardar_nome(text, text, text);
drop function if exists public.minha_conta();
drop function if exists public.enviar_placar(text, integer, integer, integer);
drop function if exists public.enviar_placar(text, text, integer, integer, integer);
drop function if exists public.enviar_placar(text, text, integer, integer, integer, text);
drop function if exists public.estado_nome(text, text);
drop function if exists public.reservar_nome(text, text);
alter table public.placar drop column if exists jogador;
drop table if exists public.jogadores;

create table if not exists public.contas (
  utilizador text primary key,          -- minúsculas, sem espaços
  senha      text   not null,           -- bcrypt
  chave      text   not null unique,    -- nome do top 10 em minúsculas
  nome       text   not null,
  at         bigint not null
);
create table if not exists public.sessoes (
  token text primary key,               -- sha256 do código de sessão guardado no aparelho
  utilizador text not null references public.contas on delete cascade on update cascade,
  at bigint not null
);
alter table public.contas enable row level security;
alter table public.sessoes enable row level security;
revoke all on public.contas, public.sessoes from anon, authenticated;   -- só pelas funções

alter table public.placar add column if not exists conta text references public.contas on delete cascade on update cascade;
create unique index if not exists placar_conta on public.placar (conta) where conta is not null;

create or replace function public.agora() returns bigint language sql stable as $$ select (extract(epoch from now()) * 1000)::bigint $$;
create or replace function public.resumo(p text) returns text language sql immutable as $$ select encode(sha256(convert_to(coalesce(p, ''), 'UTF8')), 'hex') $$;

-- conta da sessão (ou null)
create or replace function public.conta_da_sessao(p_sessao text) returns text
language sql stable security definer set search_path = public as $$
  select utilizador from sessoes where token = resumo(p_sessao) and length(coalesce(p_sessao, '')) >= 20
$$;

-- o nome está livre para esta conta? 'livre', 'meu', 'adotar' (resultado antigo feito neste aparelho) ou 'ocupado'
create or replace function public.estado_nome(p_chave text, p_conta text, p_aparelho text) returns text
language plpgsql stable security definer set search_path = public as $$
declare quem text;
begin
  select utilizador into quem from contas where chave = p_chave;
  if found then return case when quem = p_conta then 'meu' else 'ocupado' end; end if;
  if exists (select 1 from nomes where chave = p_chave) then
    return case when exists (select 1 from nomes where nomes.chave = p_chave and nomes.dono = resumo(p_aparelho) and length(coalesce(p_aparelho, '')) >= 20) then 'adotar' else 'ocupado' end;
  end if;
  if exists (select 1 from placar where chave = p_chave and conta is distinct from p_conta) then return 'ocupado'; end if;
  return 'livre';
end;
$$;

-- muda o nome da conta (e do seu resultado); herda um resultado antigo deste aparelho com esse nome
create or replace function public.por_nome(p_conta text, p_nome text, p_aparelho text) returns json
language plpgsql security definer set search_path = public as $$
declare
  n text := nome_limpo(p_nome);
  k text := chave_nome(p_nome);
  est text;
  antigo record;
  meu record;
begin
  if n = '' then return json_build_object('ok', false, 'erro', 'nome'); end if;
  est := estado_nome(k, p_conta, p_aparelho);
  if est = 'ocupado' then return json_build_object('ok', false, 'erro', 'ocupado'); end if;
  update contas set chave = k, nome = n where utilizador = p_conta;
  if est = 'adotar' then
    select * into antigo from placar where chave = k and conta is null;
    select * into meu from placar where conta = p_conta;
    if antigo.chave is not null then
      if meu.chave is null then
        update placar set conta = p_conta where chave = k and conta is null;
      else
        delete from placar where chave = k and conta is null;
        if antigo.pontos > meu.pontos then
          update placar set pontos = antigo.pontos, onda = antigo.onda, nivel = antigo.nivel, heroi = antigo.heroi, at = antigo.at where conta = p_conta;
        end if;
      end if;
    end if;
    delete from nomes where chave = k;
  end if;
  update placar set chave = k, nome = n where conta = p_conta;
  return json_build_object('ok', true, 'nome', n);
end;
$$;

create or replace function public.nova_sessao(p_conta text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(24), 'hex');
begin
  insert into sessoes (token, utilizador, at) values (resumo(t), p_conta, agora());
  return t;
end;
$$;

-- criar conta: o utilizador tem de ser novo e o nome do top 10 tem de estar livre
create or replace function public.registar(p_utilizador text, p_senha text, p_nome text, p_aparelho text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  u text := lower(btrim(coalesce(p_utilizador, '')));
  k text := chave_nome(p_nome);
  r json;
begin
  if u !~ '^[a-z0-9._-]{3,20}$' then return json_build_object('ok', false, 'erro', 'utilizador'); end if;
  if length(coalesce(p_senha, '')) < 6 or length(p_senha) > 72 then return json_build_object('ok', false, 'erro', 'senha'); end if;
  if nome_limpo(p_nome) = '' then return json_build_object('ok', false, 'erro', 'nome'); end if;
  if exists (select 1 from contas where utilizador = u) then return json_build_object('ok', false, 'erro', 'existe'); end if;
  if estado_nome(k, u, p_aparelho) = 'ocupado' then return json_build_object('ok', false, 'erro', 'ocupado'); end if;
  insert into contas (utilizador, senha, chave, nome, at) values (u, crypt(p_senha, gen_salt('bf', 8)), '~' || u, u, agora());
  r := por_nome(u, p_nome, p_aparelho);
  if not (r->>'ok')::boolean then delete from contas where utilizador = u; return r; end if;
  return json_build_object('ok', true, 'utilizador', u, 'nome', r->>'nome', 'sessao', nova_sessao(u));
end;
$$;

-- entrar noutro aparelho
create or replace function public.entrar(p_utilizador text, p_senha text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  u text := lower(btrim(coalesce(p_utilizador, '')));
  c record;
begin
  select * into c from contas where utilizador = u;
  if not found or c.senha <> crypt(coalesce(p_senha, ''), c.senha) then
    perform pg_sleep(0.5);  -- abranda quem tenta adivinhar
    return json_build_object('ok', false, 'erro', 'credenciais');
  end if;
  return json_build_object('ok', true, 'utilizador', u, 'nome', c.nome, 'sessao', nova_sessao(u));
end;
$$;

create or replace function public.minha_conta(p_sessao text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('utilizador', c.utilizador, 'nome', c.nome) from contas c where c.utilizador = conta_da_sessao(p_sessao)
$$;

create or replace function public.mudar_nome(p_sessao text, p_nome text, p_aparelho text) returns json
language plpgsql security definer set search_path = public as $$
declare u text := conta_da_sessao(p_sessao);
begin
  if u is null then return json_build_object('ok', false, 'erro', 'sessao'); end if;
  return por_nome(u, p_nome, p_aparelho);
end;
$$;

create or replace function public.mudar_senha(p_sessao text, p_senha text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare u text := conta_da_sessao(p_sessao);
begin
  if u is null then return json_build_object('ok', false, 'erro', 'sessao'); end if;
  if length(coalesce(p_senha, '')) < 6 or length(p_senha) > 72 then return json_build_object('ok', false, 'erro', 'senha'); end if;
  update contas set senha = crypt(p_senha, gen_salt('bf', 8)) where utilizador = u;
  delete from sessoes where utilizador = u and token <> resumo(p_sessao);  -- os outros aparelhos têm de voltar a entrar
  return json_build_object('ok', true);
end;
$$;

create or replace function public.sair(p_sessao text) returns void
language sql security definer set search_path = public as $$
  delete from sessoes where token = resumo(p_sessao)
$$;

-- envia um resultado da conta; fica só o melhor
create or replace function public.enviar_placar(p_sessao text, p_heroi text, p_pontos integer, p_onda integer, p_nivel integer) returns json
language plpgsql security definer set search_path = public as $$
declare
  u text := conta_da_sessao(p_sessao);
  c record;
  atual integer;
  melhorou boolean := true;
  pos integer;
begin
  if u is null then return json_build_object('erro', 'sessao'); end if;
  if p_pontos is null or p_pontos < 0 or p_pontos >= 1000000000 or p_onda is null or p_onda < 0 or p_onda >= 10000 then
    raise exception 'dados inválidos';
  end if;
  select * into c from contas where utilizador = u;
  select pontos into atual from placar where conta = u;
  if found and atual >= p_pontos then
    melhorou := false;
  elsif found then
    update placar set heroi = case when p_heroi = 'alice' then 'alice' else 'hugo' end, pontos = p_pontos, onda = p_onda,
      nivel = greatest(coalesce(p_nivel, 1), 1), at = agora(), nome = c.nome, chave = c.chave
    where conta = u;
  else
    insert into placar (chave, nome, heroi, pontos, onda, nivel, at, conta)
    values (c.chave, c.nome, case when p_heroi = 'alice' then 'alice' else 'hugo' end, p_pontos, p_onda, greatest(coalesce(p_nivel, 1), 1), agora(), u);
  end if;
  delete from placar where chave in (select chave from placar order by pontos desc, at asc offset 100);

  select r into pos from (select conta, row_number() over (order by pontos desc, at asc) as r from placar) t where conta = u;
  return json_build_object(
    'top', (select coalesce(json_agg(t), '[]'::json) from (select nome, heroi, pontos, onda, nivel, at from placar order by pontos desc, at asc limit 10) t),
    'posicao', pos,
    'melhorou', melhorou
  );
end;
$$;

-- só estas funções ficam abertas ao jogo; as auxiliares não
revoke all on function public.conta_da_sessao(text), public.estado_nome(text, text, text), public.por_nome(text, text, text), public.nova_sessao(text) from public, anon, authenticated;
revoke all on function public.registar(text, text, text, text), public.entrar(text, text), public.minha_conta(text), public.mudar_nome(text, text, text),
  public.mudar_senha(text, text), public.sair(text), public.enviar_placar(text, text, integer, integer, integer) from public;
grant execute on function public.registar(text, text, text, text), public.entrar(text, text), public.minha_conta(text), public.mudar_nome(text, text, text),
  public.mudar_senha(text, text), public.sair(text), public.enviar_placar(text, text, integer, integer, integer) to anon, authenticated;
