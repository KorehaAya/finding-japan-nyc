-- One-off data update: event_type for the 10 events imported on 2026-12-12 (rules in docs/design/icon-taxonomy.md:
-- a workshop makes an object, a class teaches a skill). Applied 2026-12-13.
update public.events e set event_type = v.t
from (values
  ('b7e3ddb0-da34-45fe-98f9-662e76eb4f39'::uuid, 'tea_ceremony'),  -- Cha-An Japanese Tea Ceremony
  ('04e2280e-6040-4047-bc08-6283ce39e21a'::uuid, 'class'),         -- Matcha 101 Whisk & Sip (learn to whisk)
  ('bc8c58f0-9e2e-4128-9c3e-fe12cd953abf'::uuid, 'workshop'),      -- Shimekazari weaving (makes an object)
  ('aa060ee9-5dc2-420a-80d1-58837d534ca4'::uuid, 'class'),         -- Japanese Calligraphy Class
  ('aaaba828-03ef-4a57-bfe0-25e1ad7e0c02'::uuid, 'tea_ceremony'),  -- Meditation and Tea (hosted tea gathering)
  ('9f909998-e73a-4347-9272-00be173ccdf9'::uuid, 'class'),         -- Urasenke Tea Class (teaches a skill)
  ('105c4932-2f5e-491f-b022-51f45acd9627'::uuid, 'workshop'),      -- Kokedama Workshop, KINKA
  ('0f75e334-c340-41c9-826f-a9b1936afafe'::uuid, 'exhibition'),    -- Opening reception, Strata (ceramics show)
  ('05a927d2-1450-48f5-b32a-d1496d3ddbc1'::uuid, 'workshop'),      -- Kokedama, BBG
  ('2d0cdd84-a25f-4256-a8c6-a3d7ab5280d8'::uuid, 'exhibition')     -- Free First Fridays, Inokuma exhibition
) as v(id, t)
where e.id = v.id;
