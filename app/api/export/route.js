const CMS_HEADERS = [
  "Title", "Sportart", "Mitglieder", "Adresse", "Web-site", "Instagram", "E-Mail",
  "Beschreibung", "Freigabe erhalten", "Gyms (Item)", "Gyms (List)"
];

const SEARCH_TERMS = [
  "MMA Gym", "Boxverein", "Kickboxen", "Muay Thai", "Brazilian Jiu Jitsu", "BJJ",
  "Judo Verein", "Karate Verein", "Taekwondo Verein", "Krav Maga", "Wing Tsun",
  "Kampfsportverein", "Kampfsportschule"
];

const SPORT_MAP = [
  ["mma", "MMA"], ["box", "Boxen"], ["kickbox", "Kickboxen"], ["muay", "Muay Thai"],
  ["thai", "Muay Thai"], ["bjj", "Brazilian Jiu-Jitsu"], ["jiu", "Brazilian Jiu-Jitsu"],
  ["grappling", "Grappling"], ["judo", "Judo"], ["karate", "Karate"],
  ["taekwondo", "Taekwondo"], ["krav", "Krav Maga"], ["wing", "Wing Tsun"],
  ["kung", "Kung Fu"], ["hapkido", "Hapkido"], ["ju-jutsu", "Ju-Jutsu"], ["ju jutsu", "Ju-Jutsu"]
];

function detectSport(name, website) {
  const text = `${name} ${website || ""}`.toLowerCase();
  const found = [];
  for (const [key, sport] of SPORT_MAP) {
    if (text.includes(key) && !found.includes(sport)) found.push(sport);
  }
  return found.length ? found.join(", ") : "Kampfsport";
}

function isCompleteAddress(address) {
  return address && /\b\d{5}\b/.test(address) && /\d/.test(address);
}

function csvEscape(value) {
  const text = String(value ?? "");
  if (text.includes('"') || text.includes(",") || text.includes("\n")) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

function toCsv(rows) {
  return [CMS_HEADERS, ...rows].map(row => row.map(csvEscape).join(",")).join("\n");
}

function dedupe(rows) {
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    const key = `${row[0].toLowerCase()}|${row[3].toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(row);
    }
  }
  return out.sort((a, b) => a[0].localeCompare(b[0], "de"));
}

async function searchPlaces(apiKey, query) {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.websiteUri,places.nationalPhoneNumber",
    },
    body: JSON.stringify({
      textQuery: query,
      languageCode: "de",
      regionCode: "DE",
      maxResultCount: 20,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Places Fehler: ${text}`);
  }

  const data = await res.json();
  return data.places || [];
}

function placeToRow(place, city) {
  const name = place.displayName?.text?.trim() || "";
  const address = place.formattedAddress?.trim() || "";
  const website = place.websiteUri?.trim() || "";

  if (!name || !isCompleteAddress(address)) return null;

  const sport = detectSport(name, website);
  const beschreibung = `${sport}-Anbieter in ${city} mit überprüfbarer Adresse.`;

  return [name, sport, "", address, website, "", "", beschreibung, "", "", ""];
}

export async function POST(request) {
  try {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "GOOGLE_PLACES_API_KEY fehlt in .env.local oder Vercel." }, { status: 500 });
    }

    const { city, max } = await request.json();
    if (!city || !city.trim()) {
      return Response.json({ error: "Stadt fehlt." }, { status: 400 });
    }

    let rows = [];
    for (const term of SEARCH_TERMS) {
      const query = `${term} in ${city} Deutschland`;
      const places = await searchPlaces(apiKey, query);
      for (const place of places) {
        const row = placeToRow(place, city);
        if (row) rows.push(row);
      }
    }

    rows = dedupe(rows).slice(0, Number(max || 50));
    const csv = "\ufeff" + toCsv(rows);

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${city.replaceAll(" ", "_")}_FightBase_Import.csv"`,
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
