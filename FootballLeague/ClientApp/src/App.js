import React, { useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import League from "./components/League";

function Home() {
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState(null);

  async function fetchLeagues() {
    setLoading(true);
    try {
      const res = await fetch("/api/statistic/all-leagues");
      if (!res.ok) {
        setLeagues([]);
        return;
      }
      const data = await res.json();
      setLeagues(data);
    } catch (e) {
      setLeagues([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLeagues();
  }, []);

  async function handleCreateLeague() {
    const name = window.prompt("Enter new league name:");
    if (!name) {
      return;
    }

    setCreating(true);
    setMessage(null);

    try {
      const res = await fetch("/api/league/Create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(name),
      });

      if (res.ok) {
        setMessage("League created successfully.");
        await fetchLeagues();
        return;
      }

      // read error text if available
      const txt = await res.text();
      setMessage(txt || "Failed to create league.");
    } catch (err) {
      setMessage("Failed to create league.");
    } finally {
      setCreating(false);
      // clear message after a short time
      setTimeout(() => setMessage(null), 5000);
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Football League</h1>
        <p className="subtitle">
          React client integrated with the ASP.NET Core API
        </p>
      </header>

      <main>
        <section className="card">
          <div className="d-flex align-items-center justify-content-between mb-3">
            <div>
              <button onClick={fetchLeagues} className="btn btn-success btn-sm">
                Refresh
              </button>
            </div>

            <h2 className="mb-0" style={{ flex: 1, textAlign: "center" }}>
              Leagues
            </h2>

            <div style={{ width: 90 }} /> {/* spacer to keep centered title */}
          </div>

          {message && <div style={{ marginBottom: 8 }}>{message}</div>}

          {loading ? (
            <p>Loading…</p>
          ) : leagues && leagues.length > 0 ? (
            <ul className="list-group league-list">
              {leagues.map((l) => {
                const url = `/league/${encodeURIComponent(l.name)}`;
                return (
                  <li
                    key={l.id}
                    className="list-group-item d-flex align-items-center league-item"
                  >
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-decoration-none flex-grow-1 text-dark d-flex align-items-center"
                      title={`Open ${l.name} in new tab`}
                    >
                      <span className="ball-emoji" aria-hidden>
                        ⚽
                      </span>
                      <span className="league-title">{l.name}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p>No leagues found</p>
          )}

          {/* Create button moved below the list as requested */}
          <div style={{ marginTop: 12, textAlign: "center" }}>
            <button
              onClick={handleCreateLeague}
              className="btn"
              disabled={creating}
              title="Create a new league"
            >
              {creating ? "Creating…" : "Create your own league"}
            </button>
          </div>
        </section>

        <section className="card">
          <h2>Next steps</h2>
          <ol>
            <li>Create a new league via POST /api/league/create</li>
            <li>
              Generate fixtures via POST
              /api/league/generate-fixtures?leagueName=YourLeague
            </li>
            <li>
              Play season (server method) — I can add an endpoint if you want
            </li>
          </ol>
        </section>
      </main>

      <footer className="footer">Server proxy: {window.location.origin}</footer>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/league/:leagueName" element={<League />} />
    </Routes>
  );
}