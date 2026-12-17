create table tickets (
  id bigint generated always as identity primary key,
  name text not null check (char_length(trim(name)) between 1 and 50),
  service text not null,
  priority boolean not null default false,
  status text not null default 'Waiting' check (status in ('Waiting', 'Served')),
  number int not null check (number > 0),
  created_at timestamptz not null default now()
);

alter table tickets enable row level security;

create policy "read tickets" on tickets for select to anon using (true);
create policy "take ticket" on tickets for insert to anon with check (status = 'Waiting');
create policy "serve ticket" on tickets for update to anon using (true) with check (status = 'Served');

grant select, insert, update on tickets to anon;
