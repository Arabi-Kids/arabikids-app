-- Sticker packs for the Design B kid screens. Every 5 stars opens the next pack
-- (see complete_activity in add_playlearn_structure.sql). Safe to re-run.
-- Sticker ids use their own "pk-" namespace and are drawn with AnimalArt keys.
insert into public.sticker_packs (id, name, order_index, sticker_ids) values
  ('farm',     'Farm Friends',     1, '{pk-sheep,pk-cow,pk-hen,pk-horse}'),
  ('desert',   'Desert Trip',      2, '{pk-camel,pk-falcon,pk-gazelle,pk-palm}'),
  ('garden',   'Busy Garden',      3, '{pk-flower,pk-bee,pk-apple,pk-grapes}'),
  ('sky',      'Sea and Sky',      4, '{pk-fish,pk-sun,pk-moon,pk-star}'),
  ('masjid',   'To the Masjid',    5, '{pk-mosque,pk-carpet,pk-dove,pk-tower}'),
  ('jungle',   'Jungle Walk',      6, '{pk-lion,pk-elephant,pk-monkey,pk-giraffe}'),
  ('fruit',    'Fruit Basket',     7, '{pk-banana,pk-pomegranate,pk-watermelon,pk-lemon}'),
  ('critters', 'Little Creatures', 8, '{pk-frog,pk-ant,pk-rabbit,pk-duck}')
on conflict (id) do nothing;

-- One-off: children who finished letters before stars existed get a star for
-- each finished letter. Packs then open one by one as they keep playing.
insert into public.child_rewards (child_id, stars)
select p.child_id, count(*)
from public.child_content_progress p
join public.content_items c on c.id = p.item_id
where p.completed_at is not null and c.kind = 'letter'
group by p.child_id
on conflict (child_id) do nothing;
