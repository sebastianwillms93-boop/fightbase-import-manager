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

const SPORT_KEYWORDS = [
  ["mma", "MMA"],
  ["mixed martial", "MMA"],
  ["box", "Boxen"],
  ["kickbox", "Kickboxen"],
  ["muay", "Muay Thai"],
  ["thai", "Muay Thai"],
  ["bjj", "Brazilian Jiu-Jitsu"],
  ["brazilian", "Brazilian Jiu-Jitsu"],
  ["jiu", "Brazilian Jiu-Jitsu"],
  ["grappling", "Grappling"],
  ["judo", "Judo"],
  ["karate", "Karate"],
  ["taekwondo", "Taekwondo"],
  ["krav", "Krav Maga"],
  ["wing", "Wing Tsun"],
  ["kung", "Kung Fu"],
  ["hapkido", "Hapkido"],
  ["ju-jutsu", "Ju-Jutsu"],
  ["ju jutsu", "Ju-Jutsu"],
  ["kampf", "Kampfsport"],
  ["martial", "Kampfsport"]
];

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

function detectSport(tags) {
  const text = Object.values(tags || {}).join(" ").toLowerCase();
  const found = [];

  for (const [key, sport] of SPORT_KEYWORDS) {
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
      "User-Agent": "FightBaseImportManager/2.0 (fightbase.net)"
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

  node["leisure"="sports_centre"]["name"~"Box|MMA|Kickbox|Muay|Judo|Karate|Taekwondo|Krav|Wing|BJJ|Kampfsport|Jiu|Ju-Jutsu|Grappling",i](${south},${west},${north},${east});
  way["leisure"="sports_centre"]["name"~"Box|MMA|Kickbox|Muay|Judo|Karate|Taekwondo|Krav|Wing|BJJ|Kampfsport|Jiu|Ju-Jutsu|Grappling",i](${south},${west},${north},${east});
  relation["leisure"="sports_centre"]["name"~"Box|MMA|Kickbox|Muay|Judo|Karate|Taekwondo|Krav|Wing|BJJ|Kampfsport|Jiu|Ju-Jutsu|Grappling",i](${south},${west},${north},${east});

  node["name"~"Box|MMA|Kickbox|Muay|Judo|Karate|Taekwondo|Krav|Wing|BJJ|Kampfsport|Jiu|Ju-Jutsu|Grappling",i](${south},${west},${north},${east});
  way["name"~"Box|MMA|Kickbox|Muay|Judo|Karate|Taekwondo|Krav|Wing|BJJ|Kampfsport|Jiu|Ju-Jutsu|Grappling",i](${south},${west},${north},${east});
  relation["name"~"Box|MMA|Kickbox|Muay|Judo|Karate|Taekwondo|Krav|Wing|BJJ|Kampfsport|Jiu|Ju-Jutsu|Grappling",i](${south},${west},${north},${east});
);
out tags center;
`;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "FightBaseImportManager/2.0 (fightbase.net)"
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

  if (!name || !hasEnoughAddress(tags)) return null;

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
