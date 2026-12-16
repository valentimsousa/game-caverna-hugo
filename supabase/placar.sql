-- Labregos: top 10 partilhado no Supabase, com contas de jogador (utilizador + palavra-passe).
-- Antes: em Authentication → Sign In / Providers → Email, desliga "Confirm email" (as contas não usam email).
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

-- ---------- contas de jogador ----------
-- Cada conta (Supabase Auth) tem um nome que aparece no top 10; o nome é único e pode ser mudado.
create table if not exists public.jogadores (
  id         uuid primary key references auth.users on delete cascade,
  utilizador text   not null unique,
  chave      text   not null unique,   -- nome em minúsculas
  nome       text   not null,
  at         bigint not null
);
alter table public.jogadores enable row level security;
revoke all on public.jogadores from anon, authenticated;

alter table public.placar add column if not exists jogador uuid references auth.users on delete cascade;
create unique index if not exists placar_jogador on public.placar (jogador) where jogador is not null;

-- as versões sem conta deixam de existir: só quem tem conta entra no top 10
drop function if exists public.enviar_placar(text, text, integer, integer, integer);
drop function if exists public.enviar_placar(text, text, integer, integer, integer, text);

-- o nome está livre para esta conta?
--   'livre'  ninguém o usa
--   'adotar' é um resultado antigo (de antes das contas) feito neste telemóvel: passa para a conta
--   'meu'    já é o nome desta conta
--   'ocupado'
create or replace function public.estado_nome(p_chave text, p_token text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  eu uuid := auth.uid();
  h text := case when p_token is null or length(p_token) < 20 then '' else encode(sha256(convert_to(p_token, 'UTF8')), 'hex') end;
  outro uuid;
begin
  select id into outro from jogadores where chave = p_chave;
  if found then return case when outro = eu then 'meu' else 'ocupado' end; end if;
  if exists (select 1 from nomes where chave = p_chave) then
    return case when exists (select 1 from nomes where chave = p_chave and dono = h) then 'adotar' else 'ocupado' end;
  end if;
  if exists (select 1 from placar where chave = p_chave and jogador is distinct from eu) then return 'ocupado'; end if;
  return 'livre';
end;
$$;

-- dá (ou muda) o nome da conta; o token é o segredo do telemóvel, para herdar resultados antigos
create or replace function public.guardar_nome(p_utilizador text, p_nome text, p_token text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  eu uuid := auth.uid();
  n text := nome_limpo(p_nome);
  k text := chave_nome(p_nome);
  est text;
  antigo record;
  meu record;
begin
  if eu is null then raise exception 'sem conta'; end if;
  if n = '' then return json_build_object('ok', false, 'erro', 'nome'); end if;
  est := estado_nome(k, p_token);
  if est = 'ocupado' then return json_build_object('ok', false, 'erro', 'ocupado'); end if;

  insert into jogadores (id, utilizador, chave, nome, at)
  values (eu, left(coalesce(p_utilizador, ''), 40), k, n, (extract(epoch from now()) * 1000)::bigint)
  on conflict (id) do update set chave = excluded.chave, nome = excluded.nome;

  if est = 'adotar' then
    -- o resultado antigo com este nome passa para a conta (fica o melhor dos dois)
    select * into antigo from placar where chave = k and jogador is null;
    select * into meu from placar where jogador = eu;
    if antigo.chave is not null then
      if meu.chave is null then
        update placar set jogador = eu where chave = k;
      else
        delete from placar where chave = k and jogador is null;
        if antigo.pontos > meu.pontos then
          update placar set pontos = antigo.pontos, onda = antigo.onda, nivel = antigo.nivel, heroi = antigo.heroi, at = antigo.at where jogador = eu;
        end if;
      end if;
    end if;
    delete from nomes where chave = k;
  end if;

  update placar set chave = k, nome = n where jogador = eu;
  return json_build_object('ok', true, 'nome', n);
end;
$$;

-- dados da conta com sessão iniciada
create or replace function public.minha_conta()
returns json
language sql
security definer
set search_path = public
as $$
  select json_build_object('utilizador', j.utilizador, 'nome', j.nome,
    'pontos', (select pontos from placar where jogador = j.id))
  from jogadores j where j.id = auth.uid()
$$;

-- envia um resultado da conta com sessão iniciada; fica só o melhor
create or replace function public.enviar_placar(p_heroi text, p_pontos integer, p_onda integer, p_nivel integer)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  eu uuid := auth.uid();
  j record;
  atual integer;
  melhorou boolean := true;
  pos integer;
begin
  if eu is null then raise exception 'sem conta'; end if;
  if p_pontos is null or p_pontos < 0 or p_pontos >= 1000000000 or p_onda is null or p_onda < 0 or p_onda >= 10000 then
    raise exception 'dados inválidos';
  end if;
  select * into j from jogadores where id = eu;
  if not found then raise exception 'sem nome'; end if;

  select pontos into atual from placar where jogador = eu;
  if found and atual >= p_pontos then
    melhorou := false;
  elsif found then
    update placar set heroi = case when p_heroi = 'alice' then 'alice' else 'hugo' end, pontos = p_pontos, onda = p_onda,
      nivel = greatest(coalesce(p_nivel, 1), 1), at = (extract(epoch from now()) * 1000)::bigint, nome = j.nome, chave = j.chave
    where jogador = eu;
  else
    insert into placar (chave, nome, heroi, pontos, onda, nivel, at, jogador)
    values (j.chave, j.nome, case when p_heroi = 'alice' then 'alice' else 'hugo' end, p_pontos, p_onda,
            greatest(coalesce(p_nivel, 1), 1), (extract(epoch from now()) * 1000)::bigint, eu);
  end if;
  delete from placar where chave in (select chave from placar order by pontos desc, at asc offset 100);

  select r into pos from (select jogador, row_number() over (order by pontos desc, at asc) as r from placar) t where jogador = eu;
  return json_build_object(
    'top', (select coalesce(json_agg(t), '[]'::json) from (select nome, heroi, pontos, onda, nivel, at from placar order by pontos desc, at asc limit 10) t),
    'posicao', pos,
    'melhorou', melhorou
  );
end;
$$;

-- já não é preciso reservar nomes sem conta
drop function if exists public.reservar_nome(text, text);

revoke all on function public.estado_nome(text, text) from public, anon, authenticated;
revoke all on function public.guardar_nome(text, text, text) from public, anon;
revoke all on function public.minha_conta() from public, anon;
revoke all on function public.enviar_placar(text, integer, integer, integer) from public, anon;
grant execute on function public.guardar_nome(text, text, text) to authenticated;
grant execute on function public.minha_conta() to authenticated;
grant execute on function public.enviar_placar(text, integer, integer, integer) to authenticated;
