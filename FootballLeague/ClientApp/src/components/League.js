import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

export default function League() {
  const { leagueName } = useParams();
  const [league, setLeague] = useState(null);
  const [loading, setLoading] = useState(false);

  const [fixtures, setFixtures] = useState(null); // null = unknown / error, [] = fetched but empty
  const [fixturesLoading, setFixturesLoading] = useState(false);
  const [creatingFixtures, setCreatingFixtures] = useState(false);
  const [error, setError] = useState(null);

  const [results, setResults] = useState(null); // played games results
  const [resultsLoading, setResultsLoading] = useState(false);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [changingTeam, setChangingTeam] = useState(false);

  useEffect(() => {
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(
          `/api/statistic/get-league-standings-by-name?leagueName=${encodeURIComponent(
            leagueName
          )}`
        );
        if (!res.ok) {
          setLeague(null);
          return;
        }
        const data = await res.json();
        setLeague(data);
      } catch (e) {
        setLeague(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [leagueName]);

  useEffect(() => {
    // fetch fixtures and, if none found, attempt to fetch played results
    async function fetchFixturesAndMaybeResults() {
      setFixturesLoading(true);
      setError(null);
      setFixtures(null);
      setResults(null);

      try {
        const res = await fetch(
          `/api/statistic/get-league-fixtures?leagueName=${encodeURIComponent(
            leagueName
          )}`
        );

        if (res.ok) {
          const data = await res.json();
          const fx = data?.fixtures ?? [];
          setFixtures(fx);

          if (!fx || fx.length === 0) {
            // no fixtures -> check if season is played (played games exist)
            await fetchPlayedGamesInternal();
          }
        } else if (res.status === 404) {
          setFixtures([]);
          await fetchPlayedGamesInternal();
        } else {
          setFixtures(null);
          setError("Failed to load fixtures");
        }
      } catch (e) {
        setFixtures(null);
        setError("Failed to load fixtures");
      } finally {
        setFixturesLoading(false);
      }
    }

    async function fetchPlayedGamesInternal() {
      setResultsLoading(true);
      try {
        const r = await fetch(
          `/api/statistic/get-league-played-games?leagueName=${encodeURIComponent(
            leagueName
          )}`
        );
        if (r.ok) {
          const data = await r.json();
          const resArr = data?.results ?? [];
          setResults(resArr);
        } else if (r.status === 404) {
          setResults([]); // no played games
        } else {
          setResults(null);
        }
      } catch {
        setResults(null);
      } finally {
        setResultsLoading(false);
      }
    }

    fetchFixturesAndMaybeResults();
  }, [leagueName]);

  async function handleCreateFixtures() {
    setCreatingFixtures(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/league/Generate-Fixtures?leagueName=${encodeURIComponent(leagueName)}`,
        { method: "POST" }
      );

      if (res.ok) {
        await Promise.all([refreshFixtures(), refreshStandings()]);
        return;
      }

      if (res.status === 400 || res.status === 404) {
        const txt = await res.text();
        setError(txt || "Could not create fixtures");
      } else {
        setError("Failed to create fixtures");
      }
    } catch {
      setError("Failed to create fixtures");
    } finally {
      setCreatingFixtures(false);
    }
  }

  async function handleAutoPlaySeason() {
    setAutoPlaying(true);
    setError(null);
    try {
      const url = `/api/game/autoplay-season?leagueName=${encodeURIComponent(
        leagueName
      )}`;
      const res = await fetch(url, { method: "GET" });

      if (res.ok) {
        await Promise.all([refreshFixtures(), refreshStandings(), refreshResults()]);
        return;
      }

      if (res.status === 400 || res.status === 404) {
        const txt = await res.text();
        setError(txt || "Could not auto-play season");
      } else {
        setError("Failed to auto-play season");
      }
    } catch {
      setError("Failed to auto-play season");
    } finally {
      setAutoPlaying(false);
    }
  }

  // Updated: refresh fixtures and results after renaming a team
  async function handleChangeTeamName(currentName) {
    if (!league) return;
    const newName = window.prompt(
      `Change team name for "${currentName}" to:`,
      currentName
    );
    if (!newName || newName.trim() === "" || newName.trim() === currentName) {
      return;
    }

    setChangingTeam(true);
    setError(null);

    const payload = {
      leagueName: league.name ?? decodeURIComponent(leagueName),
      currentTeamName: currentName,
      newTeamName: newName.trim(),
    };

    try {
      const res = await fetch("/api/team/change-name", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        // Refresh standings, fixtures and played results so UI stays in sync
        // set fixtures/results to loading state before refresh to ensure UI updates
        setFixtures(null);
        setResults(null);
        await Promise.all([refreshStandings(), refreshFixtures(), refreshResults()]);
        return;
      }

      const txt = await res.text();
      setError(txt || "Failed to change team name");
    } catch {
      setError("Failed to change team name");
    } finally {
      setChangingTeam(false);
    }
  }

  async function refreshFixtures() {
    setFixturesLoading(true);
    try {
      const res = await fetch(
        `/api/statistic/get-league-fixtures?leagueName=${encodeURIComponent(
          leagueName
        )}`
      );
      if (res.ok) {
        const data = await res.json();
        setFixtures(data?.fixtures ?? []);
      } else {
        setFixtures([]);
      }
    } catch {
      setFixtures(null);
    } finally {
      setFixturesLoading(false);
    }
  }

  async function refreshStandings() {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/statistic/get-league-standings-by-name?leagueName=${encodeURIComponent(
          leagueName
        )}`
      );
      if (res.ok) {
        const data = await res.json();
        setLeague(data);
      }
    } catch {
      // noop
    } finally {
      setLoading(false);
    }
  }

  async function refreshResults() {
    setResultsLoading(true);
    try {
      const res = await fetch(
        `/api/statistic/get-league-played-games?leagueName=${encodeURIComponent(
          leagueName
        )}`
      );
      if (res.ok) {
        const data = await res.json();
        setResults(data?.results ?? []);
      } else {
        setResults([]);
      }
    } catch {
      setResults(null);
    } finally {
      setResultsLoading(false);
    }
  }

  // group results/fixtures by round helper
  function groupByRound(arr, roundKey = "roundNumber") {
    const map = new Map();
    arr.forEach((f) => {
      const round = f.roundId ?? f.roundNumber ?? f.round ?? f[roundKey] ?? 0;
      if (!map.has(round)) map.set(round, []);
      map.get(round).push(f);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }

  function renderRoundTable(round, items, isResult = false) {
    return (
      <div key={round} className="fixtures-round">
        <div className="round-header">Round {round}</div>
        <table className="round-table" aria-label={`Round ${round} results`}>
          <thead>
            <tr>
              <th className="team-col">Home</th>
              <th className="score-col">Score</th>
              <th className="team-col">Away</th>
            </tr>
          </thead>
          <tbody>
            {items.map((f, idx) => {
              const homeScore = isResult ? Number(f.homeScore ?? 0) : null;
              const guestScore = isResult ? Number(f.guestScore ?? 0) : null;
              let homeClass = "";
              let guestClass = "";
              if (isResult && homeScore != null && guestScore != null) {
                if (homeScore > guestScore) {
                  homeClass = "winner";
                  guestClass = "loser";
                } else if (guestScore > homeScore) {
                  guestClass = "winner";
                  homeClass = "loser";
                } else {
                  homeClass = guestClass = "draw";
                }
              }

              return (
                <tr key={idx} className="round-row">
                  <td className={`team-cell ${homeClass}`}>
                    <div className="team-name-cell">{f.homeName}</div>
                  </td>
                  <td className="score-cell">
                    {isResult ? (
                      <span className="score-badge">
                        {homeScore} : {guestScore}
                      </span>
                    ) : (
                      <span className="score-placeholder">—</span>
                    )}
                  </td>
                  <td className={`team-cell ${guestClass}`}>
                    <div className="team-name-cell">{f.guestName}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  const seasonHasPlayedGames = results && results.length > 0;
  const showChangeButtons = !seasonHasPlayedGames && !resultsLoading; // visible only when no played games

  return (
    <div className="app">
      <header className="app-header">
        <h1>{league ? league.name : decodeURIComponent(leagueName)}</h1>
        <p className="subtitle">League teams, standings and fixtures</p>
      </header>

      <main>
        <section className="card">
          <div style={{ marginBottom: 12, display: "flex", gap: 8 }}>
            <Link to="/" className="btn">
              Back to leagues
            </Link>

            {!fixturesLoading &&
              fixtures &&
              fixtures.length > 0 &&
              (results == null || results.length === 0) && (
                <button className="btn" onClick={handleAutoPlaySeason} disabled={autoPlaying}>
                  {autoPlaying ? "Auto-playing…" : "Auto play season"}
                </button>
              )}
          </div>

          {loading ? (
            <p>Loading…</p>
          ) : league && league.standings && league.standings.length > 0 ? (
            <>
              <table className="standings">
                <thead>
                  <tr>
                    <th className="col-pos">#</th>
                    <th className="col-team">Team</th>
                    <th className="col-pts">Pts</th>
                    <th className="col-w">W</th>
                    <th className="col-d">D</th>
                    <th className="col-l">L</th>
                    <th className="col-gs">GS</th>
                    <th className="col-ga">GA</th>
                  </tr>
                </thead>
                <tbody>
                  {league.standings.map((t, idx) => {
                    const total = league.standings.length;
                    const isTop3 = idx < 3;
                    const isRelegated = idx >= total - 2;
                    const rowClass = isTop3
                      ? `podium podium-${idx + 1}`
                      : isRelegated
                      ? "relegated"
                      : "normal-row";

                    return (
                      <tr key={t.id} className={rowClass}>
                        <td className="pos-cell">{idx + 1}</td>
                        <td className="team-cell">
                          <div
                            className="team-row"
                            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                          >
                            <span className="team-name">{t.name}</span>

                            {showChangeButtons && (
                              <button
                                className="btn change-btn"
                                onClick={() => handleChangeTeamName(t.name)}
                                disabled={changingTeam}
                                title={`Change name for ${t.name}`}
                              >
                                {changingTeam ? "..." : "Change name"}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="pts-cell">
                          <span className="pts-badge">{t.points}</span>
                        </td>
                        <td>{t.wins}</td>
                        <td>{t.draws}</td>
                        <td>{t.loses}</td>
                        <td>{t.goalsScored}</td>
                        <td>{t.goalsEarned}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div style={{ height: 18 }} />

              <h3>Fixtures / Results</h3>

              {fixturesLoading || resultsLoading ? (
                <p>Loading fixtures & results…</p>
              ) : fixtures === null ? (
                <>
                  <p className="text-danger">Could not load fixtures.</p>
                  <button className="btn btn-sm" onClick={refreshFixtures}>
                    Retry
                  </button>
                </>
              ) : fixtures.length === 0 ? (
                // no fixtures: show played results if available, otherwise allow create
                results === null ? (
                  <p className="text-danger">Could not load played results.</p>
                ) : results.length > 0 ? (
                  <div className="fixtures-list">
                    {groupByRound(results, "roundNumber").map(([round, items]) =>
                      renderRoundTable(round, items, true)
                    )}
                  </div>
                ) : (
                  <div>
                    <p>No fixtures found for this league.</p>
                    <button className="btn btn-success" onClick={handleCreateFixtures} disabled={creatingFixtures}>
                      {creatingFixtures ? "Creating…" : "Create fixtures"}
                    </button>
                    {error && (
                      <p className="text-danger" style={{ marginTop: 8 }}>
                        {error}
                      </p>
                    )}
                  </div>
                )
              ) : (
                <div className="fixtures-list">
                  {groupByRound(fixtures, "roundId").map(([round, fixturesInRound]) =>
                    renderRoundTable(round, fixturesInRound, false)
                  )}
                </div>
              )}
            </>
          ) : (
            <p>No teams found for this league or the league does not exist.</p>
          )}
        </section>
      </main>
    </div>
  );
}