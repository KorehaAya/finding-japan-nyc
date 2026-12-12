"""Copy for approved specialties. This module never changes a decision or score."""

import re

# No stock, hours, event dates or operating status implied.
COPY = [
    ("kinokuniya", "Browse Japanese literature, manga and stationery."),
    ("daiso", "Explore Japanese variety-store finds for the kitchen, desk and home."),
    ("muji", "Explore minimalist Japanese stationery, clothing and home design."),
    ("uniqlo", "Browse Japanese casualwear and everyday basics."),
    ("shiseido|shibuyala|foula", "Explore Japanese beauty products and personal care."),
    ("tokyobike", "See Japanese city bicycle design up close."),
    (
        "yohji|studious|rebel|kaori|glamour",
        "Explore Japanese fashion and distinctive silhouettes.",
    ),
    ("kimono", "Explore kimono fabrics and Japanese dress traditions."),
    ("bandai|gashapon", "Explore Japanese capsule toys and character collectibles."),
    ("nintendo|game|pok.mon", "Explore Japanese gaming culture and collectibles."),
    ("sanrio|kitty", "Browse Hello Kitty and other Japanese character goods."),
    (
        "japan village|japanese village",
        "Explore a Japanese market hall in Brooklyn’s Industry City.",
    ),
    ("dashi okume", "Learn about Japanese soup stocks and pantry ingredients."),
    ("osakana|okonomi market", "Explore seafood through the lens of Japanese cooking."),
    ("japan premium beef", "Explore Japanese butchery and cuts of beef."),
    (
        "katagiri|sunrise mart|dainobu|midoriya|sakura-ya|taiyo foods|ten ichi",
        "Plan a Japanese pantry run or browse for snacks.",
    ),
    ("royce", "Explore Japanese chocolate and confectionery."),
    ("minamoto|kitchoan", "Discover wagashi, Japan’s traditional sweets."),
    ("beard papa", "Try a Japanese-style cream puff."),
    ("taiyaki", "Try a fish-shaped Japanese cake."),
    ("mochinut|mochi donut", "Try the chewy texture of a mochi doughnut."),
    ("mochi", "Explore Japanese-inspired chewy rice sweets."),
    ("harbs|patisserie|matsunosuke", "Explore Japanese takes on cakes and pastry."),
    ("cheese|keki", "Try a Japanese-style cheese dessert."),
    ("crepe|j-petal", "Try a Japanese-style crepe."),
    ("kakigori", "Explore Japanese shaved ice."),
    ("matcha|maiko|sorate", "Stop for matcha and explore Japanese green tea."),
    (
        "kettl|nippon cha|ippodo tea|setsugekka|cha-an",
        "Take a closer look at Japanese tea and brewing traditions.",
    ),
    (
        "noguchi",
        "Explore Isamu Noguchi’s sculpture and the relationship between art and landscape.",
    ),
    ("hill-and-pond", "Walk through a Japanese garden within Brooklyn Botanic Garden."),
    (
        "sakura park|sakura matsuri",
        "Explore New York’s connection to Japanese cherry blossom traditions.",
    ),
    (
        "japan society|japan foundation|nippon club|tenri",
        "Explore connections between Japan and New York through arts and culture.",
    ),
    ("japan cuts", "Discover Japanese cinema in New York."),
    ("origami", "Explore the Japanese art of paper folding."),
    ("ikebana|ikenobo", "Discover the Japanese art of flower arrangement."),
    ("bonsai", "Explore bonsai and the art of cultivating miniature trees."),
    ("washitsu", "Experience the design of a traditional Japanese room."),
    ("kura$", "Discover Japanese sake brewing in Brooklyn."),
    ("ronin gallery", "Explore the Japanese woodblock print tradition."),
    ("dai ichi|sara japanese pottery", "Explore Japanese ceramics and craftsmanship."),
    ("miya shoji", "See how shoji screens shape Japanese interiors."),
    (
        "teso life|teso mini",
        "Browse Japanese snacks, beauty products and household goods.",
    ),
]


def polish(row, judgment):
    if not judgment["is_japanese_attraction"]:
        return
    name = row["name"].strip()
    for pattern, draft in COPY:
        if re.search(pattern, name, re.IGNORECASE):
            judgment["why_go_draft"] = draft
            break
    short = " ".join(name.split()[:6])
    if (
        short
        and not judgment["reason"].startswith(short)
        and len(judgment["reason"].split()) <= 12
    ):
        judgment["reason"] = f"{short} — {judgment['reason'].rstrip('.')}."
