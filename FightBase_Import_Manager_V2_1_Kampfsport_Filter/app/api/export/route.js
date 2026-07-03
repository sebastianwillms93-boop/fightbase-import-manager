export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CMS_HEADERS = [
  "Title",
  "Sportart",
  "Mitglieder",
  "Adresse",
  "Web-site",
  "Instagram",
  "E-Mail",
  "Beschreibung",
  "Freigabe erhalten",
  "Gyms (Item)",
  "Gyms (List)"
];

const ALLOWED_KEYWORDS = [
  "boxclub",
  "box-club",
  "boxverein",
  "boxverein",
  "boxschule",
  "boxsport",
  "boxing club",
  "boxing gym",
  "kampfsport",
  "kampfsportschule",
  "kampfsportzentrum",
  "kampfsportverein",
  "fight club",
  "fightclub",
  "mma gym",
  "mma",
  "mixed martial arts",
  "kickbox",
  "kickboxing",
  "muay thai",
  "thaibox",
  "thai box",
  "bjj",
  "brazilian jiu",
  "jiu-jitsu",
  "jiu jitsu",
  "ju-jutsu",
  "ju jutsu",
  "grappling",
  "judo",
  "karate",
  "taekwondo",
  "teakwondo",
  "krav maga",
  "wing tsun",
  "wing chun",
  "wingtsun",
  "kung fu",
  "kungfu",
  "wrestling",
  "ringen"
];

const BLOCKED_KEYWORDS = [
  "pizzeria",
  "pizza",
  "restaurant",
  "cafe",
  "café",
  "bar",
  "bistro",
  "kiosk",
  "trinkhalle",
  "imbiss",
  "mamma",
  "della mamma",
  "asia box",
  "tea",
  "sushi",
  "hotel",
  "kirche",
  "church",
  "gemeinde",
  "emmaus",
  "arzt",
  "ärzte",
  "augenarzt",
  "zahnarzt",
  "praxis",
  "tierarzt",
  "tierambulatorium",
  "apotheke",
  "physio",
  "physiotherapie",
  "anwalt",
  "kanzlei",
  "detektei",
  "juwelier",
  "uhrmacher",
  "fotograf",
  "foto",
  "lager",
  "storage",
  "self storage",
  "myflexbox",
  "paket",
  "paketstation",
  "boxie",
  "lagerraum",
  "bauhaus",
  "baumarkt",
  "shop",
  "store",
  "supermarkt",
  "schmuck",
  "schule", 
  "kindergarten",
  "kita",
  "swinger",
  "club die eule",
  "bordell",
  "autohaus",
  "friseur",
  "kosmetik",
  "nagelstudio",
  "immobilien",
  "steuerberater",
  "versicherung"
];

const STRICT_NAME_WORDS = [
  "box",
  "boxing",
  "kampfsport",
  "kampfkunst",
  "mma",
  "kickbox",
  "muay",
  "thai",
  "bjj",
  "jiu",
  "jutsu",
  "judo",
  "karate",
  "taekwondo",
  "krav",
  "wing",
  "kung",
  "wrestling",
  "ringen",
  "dojo",
  "fight"
];

function normalise(value) {
  return String(value || "").toLowerCase();
}

function tagsText(tags) {
  return Object.entries(tags || {})
    .map(([k, v]) => `${k} ${v}`)
    .join(" ")
    .toLowerCase();
}

function isBlocked(tags) {
  const text = tagsText(tags);
  return BLOCKED_KEYWORDS.some((word) => text.includes(word));
}

function hasCombatSignal(tags) {
  const text = tagsText(tags);
  const name = normalise(tags.name || tags.operator || "");

  const sport = normalise(tags.sport || "");
  const martialSportSignal =
    sport.includes("boxing") ||
    sport.includes("kickboxing") ||
    sport.includes("martial_arts") ||
    sport.includes("judo") ||
    sport.includes("karate") ||
    sport.includes("taekwondo") ||
    sport.includes("mma") ||
    sport.includes("brazilian_jiu_jitsu") ||
    sport.includes("wrestling");

  const allowedTextSignal = ALLOWED_KEYWORDS.some((word) => text.includes(word));
  const strictNameSignal = STRICT_NAME_WORDS.some((word) => name.includes(word));

  return martialSportSignal || (allowedTextSignal && strictNameSignal);
}

function detectSport(tags) {
  const text = tagsText(tags);
  const found = [];

  const pairs = [
    ["mixed martial", "MMA"],
    ["mma", "MMA"],
    ["boxing", "Boxen"],
    ["box", "Boxen"],
    ["kickbox", "Kickboxen"],
    ["muay", "Muay Thai"],
    ["thaibox", "Muay Thai"],
    ["thai box", "Muay Thai"],
    ["bjj", "Brazilian Jiu-Jitsu"],
    ["brazilian", "Brazilian Jiu-Jitsu"],
    ["jiu", "Brazilian Jiu-Jitsu"],
    ["grappling", "Grappling"],
    ["judo", "Judo"],
    ["karate", "Karate"],
    ["taekwondo", "Taekwondo"],
    ["krav", "Krav Maga"],
    ["wing tsun", "Wing Tsun"],
    ["wing chun", "Wing Chun"],
    ["kung", "Kung Fu"],
    ["ju-jutsu", "Ju-Jutsu"],
    ["ju jutsu", "Ju-Jutsu"],
    ["wrestling", "Ringen"],
    ["ringen", "Ringen"]
  ];

  for (const [key, sport] of pairs) {
    if (text.includes(key) && !found.includes(sport)) {
      found.push(sport);
    }
  }

  return found.length ? found.join(", ") : "Kampfsport";
}

function buildAddress(tags) {
  const street = tags["addr:street"] || "";
  const house = tags["addr:housenumber"] || "";
  const postcode = tags["addr:postcode"] || "";
  const city = tags["addr:city"] || tags["addr:suburb"] || tags["addr:place"] || "";

  const line1 = [street, house].filter(Boolean).join(" ");
  const line2 = [postcode, city].filter(Boolean).join(" ");

  return [line1, line2].filter(Boolean).join(", ");
}

function hasEnoughAddress(tags) {
  return Boolean(tags["addr:street"] && (tags["addr:housenumber"] || tags["addr:postcode"]));
}

function getWebsite(tags) {
  return tags.website || tags["contact:website"] || tags.url || "";
}

function getEmail(tags) {
  return tags.email || tags["contact:email"] || "";
}

function getInstagram(tags) {
  const raw = tags.instagram || tags["contact:instagram"] || "";
  if (!raw) return "";
  if (raw.startsWith("http")) return raw;
  return `https://www.instagram.com/${raw.replace("@", "")}`;
}

function csvEscape(value) {
  const text = String(value ?? "");
  if (text.includes('"') || text.includes(",") || text.includes("\n")) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

function toCsv(rows) {
  return [CMS_HEADERS, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
}

function dedupe(rows) {
  const seen = new Set();
  const out = [];

  for (const row of rows) {
    const key = `${row[0].toLowerCase().trim()}|${row[3].toLowerCase().trim()}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(row);
    }
  }

  return out.sort((a, b) => a[0].localeCompare(b[0], "de"));
}

async function geocodeCity(city) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=de&q=${encodeURIComponent(city)}`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": "FightBaseImportManager/2.1 (fightbase.net)"
    },
    cache: "no-store"
  });

  if (!res.ok) throw new Error("Stadt konnte nicht gefunden werden.");
  const data = await res.json();
  if (!data.length) throw new Error("Stadt oder Landkreis nicht gefunden.");

  return data[0];
}

async function overpassSearch(south, west, north, east) {
  const query = `
[out:json][timeout:35];
(
  node["sport"~"boxing|kickboxing|martial_arts|judo|karate|taekwondo|mma|brazilian_jiu_jitsu|ju-jutsu|wrestling"](${south},${west},${north},${east});
  way["sport"~"boxing|kickboxing|martial_arts|judo|karate|taekwondo|mma|brazilian_jiu_jitsu|ju-jutsu|wrestling"](${south},${west},${north},${east});
  relation["sport"~"boxing|kickboxing|martial_arts|judo|karate|taekwondo|mma|brazilian_jiu_jitsu|ju-jutsu|wrestling"](${south},${west},${north},${east});

  node["name"~"Boxclub|Boxverein|Boxschule|Boxsport|Kampfsport|Kampfsportschule|MMA|Kickbox|Muay Thai|Thaibox|BJJ|Brazilian Jiu|Jiu-Jitsu|Ju-Jutsu|Grappling|Judo|Karate|Taekwondo|Krav Maga|Wing Tsun|Wing Chun|Kung Fu|Dojo|Fight",i](${south},${west},${north},${east});
  way["name"~"Boxclub|Boxverein|Boxschule|Boxsport|Kampfsport|Kampfsportschule|MMA|Kickbox|Muay Thai|Thaibox|BJJ|Brazilian Jiu|Jiu-Jitsu|Ju-Jutsu|Grappling|Judo|Karate|Taekwondo|Krav Maga|Wing Tsun|Wing Chun|Kung Fu|Dojo|Fight",i](${south},${west},${north},${east});
  relation["name"~"Boxclub|Boxverein|Boxschule|Boxsport|Kampfsport|Kampfsportschule|MMA|Kickbox|Muay Thai|Thaibox|BJJ|Brazilian Jiu|Jiu-Jitsu|Ju-Jutsu|Grappling|Judo|Karate|Taekwondo|Krav Maga|Wing Tsun|Wing Chun|Kung Fu|Dojo|Fight",i](${south},${west},${north},${east});
);
out tags center;
`;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "FightBaseImportManager/2.1 (fightbase.net)"
    },
    body: `data=${encodeURIComponent(query)}`,
    cache: "no-store"
  });

  if (!res.ok) {
    throw new Error("Kostenlose Kartensuche ist gerade nicht erreichbar. Bitte später erneut versuchen.");
  }

  return await res.json();
}

function elementToRow(el, city) {
  const tags = el.tags || {};
  const name = tags.name || tags.operator || "";

  if (!name) return null;
  if (!hasEnoughAddress(tags)) return null;
  if (isBlocked(tags)) return null;
  if (!hasCombatSignal(tags)) return null;

  const address = buildAddress(tags);
  if (!address) return null;

  const sport = detectSport(tags);
  const website = getWebsite(tags);
  const email = getEmail(tags);
  const instagram = getInstagram(tags);
  const desc = `${sport}-Anbieter in ${city} mit öffentlich eingetragener Adresse.`;

  return [
    name,
    sport,
    "",
    address,
    website,
    instagram,
    email,
    desc,
    "",
    "",
    ""
  ];
}

export async function POST(request) {
  try {
    const { city, max } = await request.json();

    if (!city || !city.trim()) {
      return Response.json({ error: "Stadt fehlt." }, { status: 400 });
    }

    const geo = await geocodeCity(city);
    const bbox = geo.boundingbox;
    const [south, north, west, east] = [bbox[0], bbox[1], bbox[2], bbox[3]];

    const data = await overpassSearch(south, west, north, east);

    let rows = [];
    for (const el of data.elements || []) {
      const row = elementToRow(el, city);
      if (row) rows.push(row);
    }

    rows = dedupe(rows).slice(0, Number(max || 50));

    const csv = "\ufeff" + toCsv(rows);

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${city.replaceAll(" ", "_")}_FightBase_Import.csv"`
      }
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
