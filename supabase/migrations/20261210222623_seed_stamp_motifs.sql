-- M1: Community stamp motifs, one per category (PRD F8 "Stamp design").
-- motif_path stays null until the art is uploaded to the `stamp-art` bucket;
-- until then the frontend draws the seal with text only.
insert into public.stamp_motifs (category, motif_key, label_en, label_ja) values
  ('grocery',        'onigiri',     'Rice ball',      'おにぎり'),
  ('stationery',     'fude',        'Brush',          '筆'),
  ('books_manga',    'makimono',    'Scroll',         '巻物'),
  ('anime_games',    'kitsune',     'Fox mask',       '狐面'),
  ('home_goods',     'kyusu',       'Teapot',         '急須'),
  ('japanese_brand', 'noren',       'Shop curtain',   '暖簾'),
  ('bakery_sweets',  'dango',       'Dango',          '団子'),
  ('cafe_tea',       'chasen',      'Tea whisk',      '茶筅'),
  ('culture_spot',   'torii',       'Torii gate',     '鳥居'),
  ('other',          'maneki_neko', 'Beckoning cat',  '招き猫')
on conflict (category) do nothing;
