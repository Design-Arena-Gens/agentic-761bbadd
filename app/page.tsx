"use client";

import { useEffect, useMemo, useState } from "react";

type DayInputs = {
  sleepHours: number;
  energy: number;
  stress: number;
  mood: string;
  hydrationLiters: number;
  exerciseMinutes: number;
  primaryFocus: string;
  personalWin: string;
  frictionPoint: string;
};

type Task = {
  id: string;
  title: string;
  category: "Focus Sprint" | "Admin Pulse" | "Wellness";
  energy: "High" | "Medium" | "Low";
  status: "Queued" | "In Motion" | "Done";
  notes?: string;
};

type Idea = {
  id: string;
  theme: string;
  concept: string;
};

type Insight = {
  headline: string;
  category: string;
  confidence: "High" | "Medium" | "Low";
  narrative: string;
  actions: string[];
  affirmation: string;
};

const defaultInputs: DayInputs = {
  sleepHours: 7.2,
  energy: 72,
  stress: 38,
  mood: "grounded",
  hydrationLiters: 2.6,
  exerciseMinutes: 25,
  primaryFocus: "Deep strategy mapping for the next sprint",
  personalWin: "Closed the feedback loop with the health coach",
  frictionPoint: "Afternoon energy dips after lunch"
};

const starterTasks: Task[] = [
  {
    id: "plan-rituals",
    title: "Map tomorrow's morning activation ritual",
    category: "Wellness",
    energy: "Medium",
    status: "Queued",
    notes: "Breathwork + journaling + sunlight"
  },
  {
    id: "strategy-block",
    title: "90-minute focus sprint on strategic roadmap",
    category: "Focus Sprint",
    energy: "High",
    status: "In Motion",
    notes: "Use energy peak between 9:00-10:30"
  },
  {
    id: "deep-nutrition",
    title: "Prep nutrient-dense meals for midweek",
    category: "Wellness",
    energy: "Low",
    status: "Queued"
  }
];

const starterIdeas: Idea[] = [
  {
    id: "movement-snacks",
    theme: "Body Activation",
    concept: "Experiment with 5-min movement snacks every 90 minutes"
  },
  {
    id: "evening-reflect",
    theme: "Wind-down",
    concept: "Start an evening reflection to log energy trends"
  }
];

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Math.random().toString(36).slice(2, 10)}`;

const STORAGE_KEY = "vital-flow-os";

export default function Home() {
  const [inputs, setInputs] = useState<DayInputs>(defaultInputs);
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [ideas, setIdeas] = useState<Idea[]>(starterIdeas);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [ideaDraft, setIdeaDraft] = useState<Idea>({
    id: "",
    theme: "",
    concept: ""
  });
  const [taskDraft, setTaskDraft] = useState<
    Pick<Task, "title" | "category" | "energy" | "notes">
  >({
    title: "",
    category: "Focus Sprint",
    energy: "Medium",
    notes: ""
  });

  useEffect(() => {
    const interval = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      setInputs(parsed.inputs ?? defaultInputs);
      setTasks(parsed.tasks?.length ? parsed.tasks : starterTasks);
      setIdeas(parsed.ideas?.length ? parsed.ideas : starterIdeas);
      setInsights(parsed.insights ?? []);
    } catch (error) {
      console.error("Failed to load saved state", error);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ inputs, tasks, ideas, insights })
    );
  }, [inputs, tasks, ideas, insights]);

  const progressSignals = useMemo(() => {
    const completionRate =
      tasks.length > 0
        ? Math.round(
            (tasks.filter((task) => task.status === "Done").length / tasks.length) *
              100
          )
        : 0;
    const wellnessAttention = Math.round(
      ((inputs.sleepHours / 8) * 40 +
        (inputs.hydrationLiters / 3) * 35 +
        (inputs.exerciseMinutes / 30) * 25) /
        1.1
    );
    const focusDensity = Math.min(
      100,
      Math.round(((inputs.energy / 100) * 45 + (100 - inputs.stress) * 0.35) / 1.15)
    );
    return {
      completionRate,
      wellnessAttention,
      focusDensity
    };
  }, [inputs, tasks]);

  const handleGenerateInsights = async () => {
    setIsLoadingInsights(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ inputs, tasks, ideas })
      });
      if (!response.ok) {
        throw new Error("Failed to generate insights");
      }
      const payload = (await response.json()) as { insights: Insight[] };
      setInsights(payload.insights);
    } catch (error) {
      console.error(error);
      setInsights([
        {
          headline: "Use the data you already trust",
          category: "System Reset",
          confidence: "Medium",
          narrative:
            "The intelligence module had trouble connecting to the engine, so fallback heuristics were applied using your latest entries.",
          actions: [
            "Double-check sleep, hydration, and stress inputs to keep trend analysis sharp",
            "Re-run the synthesis once your connection stabilises",
            "Lean on your most energising ritual to keep momentum moving"
          ],
          affirmation: "Even without automation, your attention is the operating system."
        }
      ]);
    } finally {
      setIsLoadingInsights(false);
    }
  };

  const handleTaskStatusCycle = (id: string) => {
    const order: Task["status"][] = ["Queued", "In Motion", "Done"];
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? {
              ...task,
              status: order[(order.indexOf(task.status) + 1) % order.length]
            }
          : task
      )
    );
  };

  const handleAddTask = () => {
    if (!taskDraft.title.trim()) {
      return;
    }
    setTasks((prev) => [
      ...prev,
      {
        id: createId(),
        title: taskDraft.title.trim(),
        category: taskDraft.category,
        energy: taskDraft.energy,
        status: "Queued",
        notes: taskDraft.notes?.trim() || undefined
      }
    ]);
    setTaskDraft({
      title: "",
      category: taskDraft.category,
      energy: taskDraft.energy,
      notes: ""
    });
  };

  const handleAddIdea = () => {
    if (!ideaDraft.theme.trim() || !ideaDraft.concept.trim()) {
      return;
    }
    setIdeas((prev) => [
      ...prev,
      {
        id: createId(),
        theme: ideaDraft.theme.trim(),
        concept: ideaDraft.concept.trim()
      }
    ]);
    setIdeaDraft({ id: "", theme: "", concept: "" });
  };

  const handleResetDay = () => {
    setInputs(defaultInputs);
    setTasks(starterTasks);
    setIdeas(starterIdeas);
    setInsights([]);
  };

  const sectionsReady = insights.length > 0;

  return (
    <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "2.5rem 1.5rem 4rem" }}>
      <section
        className="glass-panel"
        style={{ position: "relative", overflow: "hidden", marginBottom: "2rem" }}
      >
        <div
          style={{
            position: "absolute",
            inset: "0",
            background:
              "radial-gradient(circle at top right, rgba(56,189,248,0.18), transparent 60%)",
            pointerEvents: "none"
          }}
        />
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
            <div>
              <span className="tag">Vital Flow OS</span>
              <h1 style={{ fontSize: "2.35rem", margin: "0.9rem 0 0.6rem", fontWeight: 700 }}>
                Command your productivity + health like a personal operating system.
              </h1>
              <p style={{ margin: 0, maxWidth: "620px", color: "var(--text-secondary)" }}>
                Track the signals that matter, deploy routines, and let the integrated guide surface
                what moves the dial today.
              </p>
            </div>
            <div
              style={{
                minWidth: "240px",
                padding: "1rem 1.4rem",
                borderRadius: "16px",
                background: "rgba(15, 23, 42, 0.8)",
                border: "1px solid var(--border-subtle)"
              }}
            >
              <div style={{ fontSize: "0.8rem", letterSpacing: "0.08em", color: "var(--text-secondary)" }}>
                SYSTEM TIME
              </div>
              <div style={{ fontSize: "1.85rem", fontWeight: 600 }}>
                {clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </div>
              <div style={{ color: "var(--text-secondary)" }}>
                {clock.toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric"
                })}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "1rem", marginTop: "1.4rem", flexWrap: "wrap" }}>
            <button className="button-primary" onClick={handleGenerateInsights} disabled={isLoadingInsights}>
              {isLoadingInsights ? "Synthesising..." : "Run Adaptive Guidance"}
            </button>
            <button className="button-secondary" onClick={handleResetDay}>
              Reset to Baseline
            </button>
          </div>
        </div>
        <span className="pulse-ring" />
      </section>

      <section style={{ display: "grid", gap: "1.5rem", marginBottom: "2.5rem" }}>
        <div className="glass-panel">
          <header style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.3rem" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "1.4rem" }}>Daily Inputs</h2>
              <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                Keep your bio + execution data calibrated for precision feedback.
              </p>
            </div>
            <div style={{ display: "flex", gap: "1rem" }}>
              <MetricCard label="Momentum" value={progressSignals.focusDensity} />
              <MetricCard label="Recovery" value={progressSignals.wellnessAttention} />
              <MetricCard label="Completion" value={progressSignals.completionRate} />
            </div>
          </header>

          <div
            style={{
              display: "grid",
              gap: "1.3rem",
              gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))"
            }}
          >
            <div>
              <label htmlFor="sleep">Sleep (hrs)</label>
              <input
                id="sleep"
                type="number"
                min={0}
                max={12}
                step={0.1}
                value={inputs.sleepHours}
                onChange={(event) =>
                  setInputs((prev) => ({ ...prev, sleepHours: parseFloat(event.target.value) || 0 }))
                }
              />
            </div>
            <div>
              <label htmlFor="energy">Energy (1-100)</label>
              <input
                id="energy"
                type="number"
                min={0}
                max={100}
                step={1}
                value={inputs.energy}
                onChange={(event) =>
                  setInputs((prev) => ({ ...prev, energy: parseInt(event.target.value, 10) || 0 }))
                }
              />
            </div>
            <div>
              <label htmlFor="stress">Stress (1-100)</label>
              <input
                id="stress"
                type="number"
                min={0}
                max={100}
                step={1}
                value={inputs.stress}
                onChange={(event) =>
                  setInputs((prev) => ({ ...prev, stress: parseInt(event.target.value, 10) || 0 }))
                }
              />
            </div>
            <div>
              <label htmlFor="mood">Mood Anchor</label>
              <select
                id="mood"
                value={inputs.mood}
                onChange={(event) => setInputs((prev) => ({ ...prev, mood: event.target.value }))}
              >
                <option value="energised">Energised</option>
                <option value="grounded">Grounded</option>
                <option value="stretched">Stretched</option>
                <option value="under-recovered">Under-recovered</option>
              </select>
            </div>
            <div>
              <label htmlFor="hydration">Hydration (L)</label>
              <input
                id="hydration"
                type="number"
                min={0}
                max={5}
                step={0.1}
                value={inputs.hydrationLiters}
                onChange={(event) =>
                  setInputs((prev) => ({
                    ...prev,
                    hydrationLiters: parseFloat(event.target.value) || 0
                  }))
                }
              />
            </div>
            <div>
              <label htmlFor="exercise">Movement Minutes</label>
              <input
                id="exercise"
                type="number"
                min={0}
                max={180}
                step={5}
                value={inputs.exerciseMinutes}
                onChange={(event) =>
                  setInputs((prev) => ({
                    ...prev,
                    exerciseMinutes: parseInt(event.target.value, 10) || 0
                  }))
                }
              />
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1.3rem",
              marginTop: "1.2rem"
            }}
          >
            <div>
              <label htmlFor="focus">Primary Focus</label>
              <textarea
                id="focus"
                rows={3}
                value={inputs.primaryFocus}
                onChange={(event) =>
                  setInputs((prev) => ({ ...prev, primaryFocus: event.target.value }))
                }
              />
            </div>
            <div>
              <label htmlFor="wins">Today&apos;s win</label>
              <textarea
                id="wins"
                rows={3}
                value={inputs.personalWin}
                onChange={(event) =>
                  setInputs((prev) => ({ ...prev, personalWin: event.target.value }))
                }
              />
            </div>
            <div>
              <label htmlFor="friction">Friction point</label>
              <textarea
                id="friction"
                rows={3}
                value={inputs.frictionPoint}
                onChange={(event) =>
                  setInputs((prev) => ({ ...prev, frictionPoint: event.target.value }))
                }
              />
            </div>
          </div>
        </div>

        <div className="glass-panel">
          <header style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
            <div>
              <h2 style={{ margin: "0 0 0.2rem" }}>Execution Board</h2>
              <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                Architect your day with energy-aware focus blocks.
              </p>
            </div>
          </header>

          <div
            style={{
              display: "grid",
              gap: "1.3rem",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              marginTop: "1.5rem"
            }}
          >
            <div className="gradient-border" style={{ padding: "1.2rem", borderRadius: "20px" }}>
              <h3 style={{ marginTop: 0, marginBottom: "0.8rem" }}>Create new block</h3>
              <input
                placeholder="Title"
                value={taskDraft.title}
                onChange={(event) => setTaskDraft((prev) => ({ ...prev, title: event.target.value }))}
                style={{ marginBottom: "0.7rem" }}
              />
              <div style={{ display: "flex", gap: "0.7rem", marginBottom: "0.7rem" }}>
                <select
                  value={taskDraft.category}
                  onChange={(event) =>
                    setTaskDraft((prev) => ({
                      ...prev,
                      category: event.target.value as Task["category"]
                    }))
                  }
                >
                  <option value="Focus Sprint">Focus Sprint</option>
                  <option value="Admin Pulse">Admin Pulse</option>
                  <option value="Wellness">Wellness</option>
                </select>
                <select
                  value={taskDraft.energy}
                  onChange={(event) =>
                    setTaskDraft((prev) => ({
                      ...prev,
                      energy: event.target.value as Task["energy"]
                    }))
                  }
                >
                  <option value="High">High energy</option>
                  <option value="Medium">Medium energy</option>
                  <option value="Low">Low energy</option>
                </select>
              </div>
              <textarea
                placeholder="Notes or intention"
                rows={2}
                value={taskDraft.notes}
                onChange={(event) => setTaskDraft((prev) => ({ ...prev, notes: event.target.value }))}
              />
              <button className="button-primary" style={{ marginTop: "0.8rem", width: "100%" }} onClick={handleAddTask}>
                Add focus block
              </button>
            </div>

            {["Queued", "In Motion", "Done"].map((status) => (
              <div key={status}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: "0 0 0.3rem" }}>{status}</h3>
                  <span className="badge">
                    {tasks.filter((task) => task.status === status).length} items
                  </span>
                </div>
                <div className="card-grid">
                  {tasks
                    .filter((task) => task.status === status)
                    .map((task) => (
                      <button
                        key={task.id}
                        className="gradient-border"
                        onClick={() => handleTaskStatusCycle(task.id)}
                        style={{
                          textAlign: "left",
                          padding: "1rem",
                          borderRadius: "16px",
                          background:
                            status === "Done"
                              ? "rgba(49, 196, 141, 0.15)"
                              : "linear-gradient(135deg, rgba(15,23,42,0.75), rgba(15,23,42,0.6))",
                          cursor: "pointer"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span className="badge">{task.category}</span>
                          <span
                            className="badge"
                            style={{
                              background:
                                task.energy === "High"
                                  ? "rgba(56,189,248,0.18)"
                                  : task.energy === "Medium"
                                  ? "rgba(250,204,21,0.18)"
                                  : "rgba(103,232,249,0.15)"
                            }}
                          >
                            {task.energy}
                          </span>
                        </div>
                        <h4 style={{ marginBottom: "0.5rem", marginTop: "0.8rem" }}>{task.title}</h4>
                        {task.notes && (
                          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                            {task.notes}
                          </p>
                        )}
                        <p style={{ margin: "0.6rem 0 0", fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                          Tap to cycle state → {status === "Queued" ? "In Motion" : status === "In Motion" ? "Done" : "Queued"}
                        </p>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="glass-panel"
          style={{
            display: "grid",
            gap: "1.3rem",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))"
          }}
        >
          <div>
            <h2 style={{ marginTop: 0, marginBottom: "0.7rem" }}>Idea Lab</h2>
            <input
              placeholder="Theme (e.g. Morning Upgrade)"
              value={ideaDraft.theme}
              onChange={(event) => setIdeaDraft((prev) => ({ ...prev, theme: event.target.value }))}
              style={{ marginBottom: "0.65rem" }}
            />
            <textarea
              placeholder="Describe the experiment or habit concept"
              rows={3}
              value={ideaDraft.concept}
              onChange={(event) =>
                setIdeaDraft((prev) => ({ ...prev, concept: event.target.value }))
              }
            />
            <button className="button-secondary" style={{ width: "100%", marginTop: "0.8rem" }} onClick={handleAddIdea}>
              Save spark
            </button>
          </div>

          <div style={{ gridColumn: "span 2", display: "grid", gap: "0.9rem" }}>
            {ideas.length === 0 ? (
              <div
                className="gradient-border"
                style={{ padding: "1rem", borderRadius: "18px", color: "var(--text-secondary)" }}
              >
                No saved experiments yet. Drop in a theme + concept to start the lab.
              </div>
            ) : (
              ideas.map((idea) => (
                <div
                  key={idea.id}
                  className="gradient-border"
                  style={{
                    padding: "1.1rem 1.2rem",
                    borderRadius: "18px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.4rem"
                  }}
                >
                  <span className="badge">{idea.theme}</span>
                  <div style={{ fontWeight: 600 }}>{idea.concept}</div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    Promoted to AI for synthesis.
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="glass-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.2rem" }}>
          <div>
            <h2 style={{ margin: 0 }}>AI Guidance Console</h2>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              Adaptive patterns tuned to your inputs across productivity and health.
            </p>
          </div>
          <div className="badge" style={{ background: "rgba(56,189,248,0.16)", color: "var(--accent)" }}>
            {sectionsReady ? "Updated" : "Awaiting run"}
          </div>
        </div>

        {sectionsReady ? (
          <div
            style={{
              display: "grid",
              gap: "1.1rem",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))"
            }}
          >
            {insights.map((insight) => (
              <article
                key={insight.headline}
                className="gradient-border"
                style={{
                  padding: "1.3rem",
                  borderRadius: "20px",
                  background: "linear-gradient(180deg, rgba(15,23,42,0.78), rgba(15,23,42,0.58))",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.8rem"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="badge">{insight.category}</span>
                  <span
                    className="badge"
                    style={{
                      background:
                        insight.confidence === "High"
                          ? "rgba(34,197,94,0.25)"
                          : insight.confidence === "Medium"
                          ? "rgba(250,204,21,0.22)"
                          : "rgba(148,163,184,0.18)"
                    }}
                  >
                    {insight.confidence} confidence
                  </span>
                </div>
                <h3 style={{ margin: 0 }}>{insight.headline}</h3>
                <p style={{ margin: 0, color: "var(--text-secondary)" }}>{insight.narrative}</p>
                <div style={{ display: "grid", gap: "0.4rem" }}>
                  {insight.actions.map((action, index) => (
                    <div
                      key={index}
                      style={{
                        display: "flex",
                        gap: "0.65rem",
                        alignItems: "flex-start",
                        fontSize: "0.92rem",
                        lineHeight: 1.45
                      }}
                    >
                      <span style={{ color: "var(--accent)" }}>▹</span>
                      <span>{action}</span>
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    marginTop: "auto",
                    paddingTop: "0.6rem",
                    borderTop: "1px solid rgba(148,163,184,0.18)",
                    fontSize: "0.85rem",
                    color: "rgba(209,213,219,0.8)"
                  }}
                >
                  {insight.affirmation}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div
            className="gradient-border"
            style={{
              padding: "1.5rem",
              borderRadius: "22px",
              color: "var(--text-secondary)",
              textAlign: "center"
            }}
          >
            Activate the guidance engine to surface a personalised operating plan.
          </div>
        )}
      </section>
    </main>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div
      style={{
        minWidth: "120px",
        padding: "0.7rem 0.9rem",
        borderRadius: "14px",
        background: "rgba(15, 23, 42, 0.65)",
        border: "1px solid var(--border-subtle)"
      }}
    >
      <div style={{ fontSize: "0.75rem", letterSpacing: "0.08em", color: "var(--text-secondary)" }}>
        {label.toUpperCase()}
      </div>
      <div style={{ fontSize: "1.35rem", fontWeight: 600 }}>{value}%</div>
      <div className="metric-bar" style={{ marginTop: "0.4rem" }}>
        <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}
