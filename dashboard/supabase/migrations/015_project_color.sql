-- Run this in the Supabase SQL editor.
-- Projects and CHI goals get a color; their tasks take it on. Existing ones
-- are given distinct colors to start (change any of them in the app).

alter table projects
  add column if not exists color text;

update projects p
set color = c.color
from (
  select id,
    (array['pink','blue','green','orange','purple','teal','yellow','red'])[
      ((row_number() over (partition by user_id, space order by created_at) - 1) % 8) + 1
    ] as color
  from projects
) c
where p.id = c.id and p.color is null;
