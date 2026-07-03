"use client";

import { useState } from "react";

export default function Home() {
  const [city, setCity] = useState("");
  const [max, setMax] = useState(50);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  async function createCsv() {
    if (!city.trim()) {
      alert("Bitte Stadt oder Landkreis eingeben.");
      return;
    }

    setLoading(true);
    setStatus("Kostenlose Suche läuft über öffentliche Kartendaten...");

    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ city, max })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "CSV konnte nicht erstellt werden.");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${city.replaceAll(" ", "_")}_FightBase_Import.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setStatus("CSV wurde erstellt und heruntergeladen.");
    } catch (err) {
      setStatus(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <section className="card">
        <div className="badge">FightBase</div>
        <h1>Import Manager V2</h1>
        <p>
          Kostenlose Version ohne Google API. Stadt oder Landkreis eingeben,
          Kampfsportvereine suchen und direkt als Wix-CMS-CSV exportieren.
        </p>

        <label>Stadt oder Landkreis</label>
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="z. B. Aachen, Köln, Düsseldorf"
        />

        <label>Maximale Datensätze</label>
        <input
          type="number"
          value={max}
          onChange={(e) => setMax(Number(e.target.value))}
          min="1"
          max="200"
        />

        <button onClick={createCsv} disabled={loading}>
          {loading ? "Erstelle CSV..." : "CSV erstellen"}
        </button>

        {status && <div className="status">{status}</div>}

        <div className="hint">
          Ausgabe: Title, Sportart, Mitglieder, Adresse, Web-site, Instagram,
          E-Mail, Beschreibung, Freigabe erhalten, Gyms (Item), Gyms (List).
        </div>
        <div className="small">
          Datenquelle: öffentliche OpenStreetMap/Overpass-Daten. Unvollständige
          Einträge ohne klare Adresse werden ausgelassen.
        </div>
      </section>
    </main>
  );
}
