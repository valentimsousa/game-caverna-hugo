-- Labregos: top 10 partilhado no Supabase, com cada nome reservado para o telemóvel que o usou primeiro.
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

-- Cada telemóvel guarda um segredo aleatório; aqui só fica o seu resumo (sha256), por isso ninguém o consegue copiar.
-- Para libertar um nome (por exemplo, se mudaste de telemóvel): Table Editor → nomes → apaga a linha desse nome.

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
  select left(btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[^[:alnum:] ._!?''-]', '', 'g'), '\s+', ' ', 'g')), 16)
$$;
create or replace function public.chave_nome(p text) returns text language sql immutable as $$
  select lower(translate(public.nome_limpo(p), 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ', 'áàâãäéèêëíìîïóòôõöúùûüçñ'))
$$;

-- reserva o nome para este telemóvel; devolve false se já for de outro
create or replace function public.reservar_nome(p_nome text, p_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n text := nome_limpo(p_nome);
  k text := chave_nome(p_nome);
  h text;
  atual text;
begin
  if n = '' or p_token is null or length(p_token) < 20 or length(p_token) > 100 then
    raise exception 'dados inválidos';
  end if;
  h := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  select dono into atual from nomes where chave = k;
  if found then return atual = h; end if;
  insert into nomes (chave, nome, dono, at) values (k, n, h, (extract(epoch from now()) * 1000)::bigint)
  on conflict (chave) do nothing;
  return (select dono = h from nomes where chave = k);
end;
$$;

-- a versão antiga (sem segredo) deixa de existir: só o dono do nome pode enviar resultados
drop function if exists public.enviar_placar(text, text, integer, integer, integer);

create or replace function public.enviar_placar(p_nome text, p_heroi text, p_pontos integer, p_onda integer, p_nivel integer, p_token text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  n text := nome_limpo(p_nome);
  k text := chave_nome(p_nome);
  atual integer;
  melhorou boolean := true;
  pos integer;
begin
  if n = '' or p_pontos is null or p_pontos < 0 or p_pontos >= 1000000000
     or p_onda is null or p_onda < 0 or p_onda >= 10000 then
    raise exception 'dados inválidos';
  end if;
  if not reservar_nome(p_nome, p_token) then
    return json_build_object('ocupado', true);
  end if;

  select pontos into atual from placar where chave = k;
  if found and atual >= p_pontos then
    melhorou := false;
  else
    insert into placar (chave, nome, heroi, pontos, onda, nivel, at)
    values (k, n, case when p_heroi = 'alice' then 'alice' else 'hugo' end, p_pontos, p_onda,
            greatest(coalesce(p_nivel, 1), 1), (extract(epoch from now()) * 1000)::bigint)
    on conflict (chave) do update
      set nome = excluded.nome, heroi = excluded.heroi, pontos = excluded.pontos,
          onda = excluded.onda, nivel = excluded.nivel, at = excluded.at;
    delete from placar where chave in (select chave from placar order by pontos desc, at asc offset 100);
  end if;

  select r into pos from (select chave, row_number() over (order by pontos desc, at asc) as r from placar) t where chave = k;
  return json_build_object(
    'top', (select coalesce(json_agg(t), '[]'::json) from (select nome, heroi, pontos, onda, nivel, at from placar order by pontos desc, at asc limit 10) t),
    'posicao', pos,
    'melhorou', melhorou
  );
end;
$$;

revoke all on function public.reservar_nome(text, text) from public;
revoke all on function public.enviar_placar(text, text, integer, integer, integer, text) from public;
grant execute on function public.reservar_nome(text, text) to anon, authenticated;
grant execute on function public.enviar_placar(text, text, integer, integer, integer, text) to anon, authenticated;
