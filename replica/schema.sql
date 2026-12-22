-- Gydust personal clone: logical schema (SQLite dialect).
-- The app stores the same five tables as JSON collections in localStorage
-- behind src/lib/store.ts. One local user; every row is theirs.

create table favorites (
  anime_id     integer primary key,
  title        text not null,
  cover        text,
  color        text,
  added_at     integer not null,              -- UTC epoch ms
  episodes     integer not null default 0
);

create table progress (
  anime_id     integer not null references favorites(anime_id) on delete cascade,
  episode      integer not null check (episode >= 0),
  position_sec real not null default 0 check (position_sec >= 0),
  duration_sec real not null default 0 check (duration_sec >= 0),
  finished     integer not null default 0 check (finished in (0, 1)),
  title        text,
  cover        text,
  updated_at   integer not null,
  primary key (anime_id, episode),
  check (position_sec <= duration_sec + 1)
);
create index progress_recent on progress (updated_at desc);

create table sources (
  anime_id     integer not null,
  episode      integer not null check (episode >= 0),
  url          text not null,
  label        text not null default 'Sumber utama',
  kind         text not null default 'url' check (kind in ('url', 'file')),
  added_at     integer not null,
  primary key (anime_id, episode, url)
);

create table offline (
  anime_id     integer not null,
  episode      integer not null check (episode >= 0),
  title        text,
  cover        text,
  url          text,
  saved_at     integer not null,
  primary key (anime_id, episode)
);

create table settings (
  key          text primary key,
  value        text not null
);
-- keys: display_name, autoplay_next ('1' | '0'), data_version
