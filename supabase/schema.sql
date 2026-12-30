-- biasly database schema.
--
-- Run in Supabase Dashboard -> SQL Editor. Safe to run more than once: it
-- creates what is missing and never drops or rewrites data. `create table if
-- not exists` does not change a table that already exists, so ship later column
-- changes as `alter table` statements.
--
-- Access model: the app reads and writes on the server with the service role.
-- Row level security is on with no policies, and `anon` / `authenticated` have
-- no privileges, so the publishable key cannot read or write anything.

begin;

-- pgvector. The cast loads the library, which lets the function below set
-- `ivfflat.probes` when this file is run again.
create extension if not exists vector with schema extensions;
select '[1]'::extensions.vector;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name ~ '\S'),
  -- Homepage entry page. The only URL scraping starts from.
  listing_url text not null unique check (listing_url ~ '\S'),
  parser_strategy text,
  is_active boolean not null default true,
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources (id) on delete restrict,
  original_url text not null unique check (original_url ~ '\S'),
  -- Same as original_url when the page declares no canonical URL.
  canonical_url text not null unique check (canonical_url ~ '\S'),
  title text not null check (title ~ '\S'),
  image_url text not null check (image_url ~ '\S'),
  published_at timestamptz not null,
  -- Paragraphs are separated by a blank line.
  raw_text text not null check (raw_text ~ '\S'),
  scraped_at timestamptz not null default now(),
  -- Set by a trigger when the analysis is saved.
  analyzed_at timestamptz
);

create table if not exists public.article_analyses (
  article_id uuid primary key references public.articles (id) on delete cascade,
  -- One point per line.
  summary text not null check (summary ~ '\S'),
  sentiment_score numeric(4, 3) not null
    check (sentiment_score between -1 and 1),
  sentiment_label text not null
    check (sentiment_label in ('positive', 'neutral', 'negative')),
  left_percentage numeric(5, 2) not null
    check (left_percentage between 0 and 100),
  center_percentage numeric(5, 2) not null
    check (center_percentage between 0 and 100),
  right_percentage numeric(5, 2) not null
    check (right_percentage between 0 and 100),
  bias_score numeric(5, 4) not null
    generated always as ((right_percentage - left_percentage) / 100) stored,
  bias_label text not null
    check (bias_label in ('left', 'center', 'right', 'mixed', 'unclear')),
  confidence numeric(4, 3) not null check (confidence between 0 and 1),
  framing_notes text not null check (framing_notes ~ '\S'),
  loaded_terms text[] not null default '{}',
  disclaimer text not null check (disclaimer ~ '\S'),
  model text not null check (model ~ '\S'),
  created_at timestamptz not null default now(),
  constraint article_analyses_percentages_total
    check (left_percentage + center_percentage + right_percentage = 100)
);

create table if not exists public.logs (
  id bigint generated always as identity primary key,
  level text not null check (level in ('info', 'warn', 'error')),
  event text not null check (event ~ '\S'),
  message text not null check (message ~ '\S'),
  context jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- For related articles. Null until the article is embedded.
alter table public.article_analyses
  add column if not exists embedding extensions.vector(1536);

-- ---------------------------------------------------------------------------
-- Indexes (primary keys and unique constraints already have their own)
-- ---------------------------------------------------------------------------

create index if not exists articles_source_id_idx
  on public.articles (source_id);

create index if not exists articles_analyzed_published_at_idx
  on public.articles (published_at desc)
  where analyzed_at is not null;

create index if not exists logs_created_at_idx
  on public.logs (created_at desc);

create index if not exists article_analyses_embedding_idx
  on public.article_analyses
  using ivfflat (embedding extensions.vector_cosine_ops) with (lists = 10);

-- ---------------------------------------------------------------------------
-- Saving an embedding marks its article analyzed, in the same transaction
-- ---------------------------------------------------------------------------

create or replace function public.set_article_analyzed_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.articles
  set analyzed_at = coalesce(analyzed_at, now())
  where id = new.article_id;

  return new;
end;
$$;

revoke execute on function public.set_article_analyzed_at()
  from public, anon, authenticated;

create or replace trigger article_analyses_set_analyzed_at
  after insert or update of embedding on public.article_analyses
  for each row
  when (new.embedding is not null)
  execute function public.set_article_analyzed_at();

-- ---------------------------------------------------------------------------
-- Related articles: nearest embeddings by cosine distance
-- ---------------------------------------------------------------------------

-- Probing all 10 lists searches every row. With few rows the default of one
-- list would return too few matches.
create or replace function public.match_related_articles(
  p_article_id uuid,
  p_embedding extensions.vector(1536),
  p_limit integer default 5
)
returns table (
  id uuid,
  title text,
  source_name text,
  image_url text,
  published_at timestamptz,
  raw_text text
)
language sql
stable
security invoker
set search_path = ''
set ivfflat.probes = 10
as $$
  select a.id, a.title, s.name, a.image_url, a.published_at, a.raw_text
  from public.article_analyses as aa
  join public.articles as a on a.id = aa.article_id
  join public.sources as s on s.id = a.source_id
  where aa.embedding is not null
    and a.analyzed_at is not null
    and a.id <> p_article_id
  order by aa.embedding operator(extensions.<=>) p_embedding
  limit least(greatest(p_limit, 0), 5);
$$;

revoke execute on function
  public.match_related_articles(uuid, extensions.vector, integer)
  from public, anon, authenticated;
grant execute on function
  public.match_related_articles(uuid, extensions.vector, integer)
  to service_role;

-- ---------------------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------------------

alter table public.sources enable row level security;
alter table public.articles enable row level security;
alter table public.article_analyses enable row level security;
alter table public.logs enable row level security;

revoke all on table
  public.sources,
  public.articles,
  public.article_analyses,
  public.logs
from anon, authenticated, service_role;

-- Only what the app uses. Nothing grants delete: articles are append-only.
grant select on table public.sources to service_role;
grant select, insert, update on table public.articles to service_role;
grant select, insert, update on table public.article_analyses to service_role;
grant select, insert on table public.logs to service_role;

commit;

-- Make the Data API pick up the new tables straight away.
notify pgrst, 'reload schema';
