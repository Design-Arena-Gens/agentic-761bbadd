import { NextResponse } from "next/server";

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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const normalise = (value: number, max: number) => clamp((value / max) * 100, 0, 100);

function computeConfidence(inputs: DayInputs): Insight["confidence"] {
  const restorativeIndex =
    normalise(inputs.sleepHours, 8) * 0.45 +
    normalise(inputs.hydrationLiters, 3) * 0.25 +
    normalise(inputs.exerciseMinutes, 45) * 0.2 +
    (100 - inputs.stress) * 0.1;
  if (restorativeIndex >= 72) return "High";
  if (restorativeIndex >= 48) return "Medium";
  return "Low";
}

function dominantTaskCategory(tasks: Task[]): string {
  if (tasks.length === 0) {
    return "Focus Sprint";
  }
  const counts = tasks.reduce<Record<string, number>>((acc, task) => {
    acc[task.category] = (acc[task.category] ?? 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Focus Sprint";
}

function readinessNarrative(inputs: DayInputs) {
  const sleepBand = inputs.sleepHours >= 7.5 ? "well-charged" : inputs.sleepHours >= 6.5 ? "moderately recovered" : "under fueled";
  const stressCue =
    inputs.stress > 65
      ? "Stress is pressing upward, so we anchor today with shorter bursts and deliberate breath resets."
      : inputs.stress > 45
      ? "Stress markers are manageable but monitor for cognitive drag in the afternoon."
      : "Stress levels are cooperative—protect the state by spacing meetings and shallow work.";
  const energyCue =
    inputs.energy > 75
      ? "Your energy telemetry is poised for deep creative output."
      : inputs.energy > 55
      ? "Energy is steady—schedule meaningful work during the next two focus windows."
      : "Energy is muted—lean into recovery rituals and stack quick wins.";
  return `You're ${sleepBand} from sleep and hydration. ${energyCue} ${stressCue}`;
}

function deriveActions(inputs: DayInputs, tasks: Task[], ideas: Idea[]): string[] {
  const topTask = tasks.find((task) => task.status !== "Done");
  const hydrationCorrection =
    inputs.hydrationLiters < 2.2
      ? "Load a hydration micro-habit: 300 ml water before each context switch."
      : "Keep hydration on autopilot—set a mid-afternoon reminder to top off.";
  const stressBalancer =
    inputs.stress > 65
      ? "Slot a 10-minute somatic reset (box breathing + forward fold) between major blocks."
      : inputs.stress < 35
      ? "Use low stress to push a longer focus block (90 minutes) before noon."
      : "Pair every deep work entry with a scripted 3-minute exhale protocol.";
  const ideaCue = ideas.length
    ? `Activate the idea lab: test "${ideas[ideas.length - 1].theme}" as today's experiment.`
    : "Seed the idea lab with a new recovery or focus experiment before shutdown.";

  const actions: string[] = [
    topTask
      ? `Protect a ${topTask.energy.toLowerCase()}-energy window for "${topTask.title}". Block notifications and set a visible countdown.`
      : "No priority block is flagged. Define one anchor task to claim your best energy."
  ];

  actions.push(hydrationCorrection);
  actions.push(stressBalancer);
  actions.push(ideaCue);
  if (inputs.exerciseMinutes < 20) {
    actions.push("Inject a 15-minute mobility or walk session before evening to convert unused energy.");
  }
  return actions.slice(0, 4);
}

function generateFocusInsight(inputs: DayInputs, tasks: Task[], ideas: Idea[]): Insight {
  const category = dominantTaskCategory(tasks);
  const confidence = computeConfidence(inputs);
  return {
    headline: `Prime the ${category.toLowerCase()} cadence`,
    category: "Productivity Engine",
    confidence,
    narrative: readinessNarrative(inputs),
    actions: deriveActions(inputs, tasks, ideas),
    affirmation: "You don't manage time; you allocate intention. Stay precise."
  };
}

function recoveryNarrative(inputs: DayInputs): string {
  const sleepPayment =
    inputs.sleepHours >= 7.5
      ? "Sleep debt is in the green."
      : inputs.sleepHours >= 6.5
      ? "Sleep debt is manageable but tread carefully."
      : "Sleep debt is accumulating—treat tonight as a recovery mission.";
  const exerciseCue =
    inputs.exerciseMinutes >= 35
      ? "Movement volume is strong. Maintain it with a gentle evening stretch."
      : inputs.exerciseMinutes >= 20
      ? "Movement input is adequate—reinforce it with light mobility."
      : "Movement is light; add a low-intensity walk to reset your nervous system.";
  const moodCue =
    inputs.mood === "energised"
      ? "Mood is sunshine—channel it into flow and community moments."
      : inputs.mood === "grounded"
      ? "Mood is balanced—use it to hold focus while staying aware of subtle dips."
      : inputs.mood === "stretched"
      ? "Mood feels stretched—protect recovery edges and externalise decisions."
      : "Mood is under-recovered—lower the cognitive load and connect with a stabilising ritual.";
  return `${sleepPayment} ${exerciseCue} ${moodCue}`;
}

function recoveryActions(inputs: DayInputs): string[] {
  const blocks: string[] = [];
  if (inputs.sleepHours < 7) {
    blocks.push("Set a 45-minute pre-sleep runway: lights dim, tech off, magnesium or tea.");
  } else {
    blocks.push("Keep your pre-sleep runway sacred—tonight's consistency keeps momentum.");
  }
  if (inputs.stress > 60) {
    blocks.push("Schedule a 20-minute nervous system downshift (breath ladder + long walk).");
  } else if (inputs.stress < 35) {
    blocks.push("Ride the low stress wave: add a playful movement break before dinner.");
  }
  if (inputs.hydrationLiters < 2) {
    blocks.push("Front-load hydration tomorrow with a mineralised morning litre.");
  }
  blocks.push("Log one highlight + one friction at shutdown to maintain awareness loops.");
  return blocks.slice(0, 4);
}

function generateRecoveryInsight(inputs: DayInputs): Insight {
  return {
    headline: "Lock in recovery protocols",
    category: "Health Stack",
    confidence: computeConfidence(inputs),
    narrative: recoveryNarrative(inputs),
    actions: recoveryActions(inputs),
    affirmation: "Recovery is the multiplier—every ritual you honour returns energy tomorrow."
  };
}

function generateExperimentInsight(tasks: Task[], ideas: Idea[], inputs: DayInputs): Insight {
  const queuedBlocks = tasks.filter((task) => task.status === "Queued").length;
  const inMotion = tasks.filter((task) => task.status === "In Motion").length;
  const theme =
    ideas.length > 0 ? ideas[ideas.length - 1].theme : queuedBlocks > 0 ? "Focus Calibration" : "Energy Calibration";
  const ideaHint =
    ideas.length > 0 ? ideas[ideas.length - 1].concept : "Prototype a 25-minute focus block with a 5-minute cool-down.";
  const narrative = `You have ${queuedBlocks} queued focus blocks and ${inMotion} already in motion. Use the lab to experiment within the "${theme}" theme.`;
  const actions = [
    `Design a micro-experiment: ${ideaHint}`,
    "Define success criteria (energy after, emotional tone, output quality) before you start.",
    "Run the experiment once today and log the signal immediately after completion.",
    "Share the best insight with future-you—add it to the win column tonight."
  ];
  const confidence: Insight["confidence"] = inputs.energy > 60 ? "High" : inputs.energy > 40 ? "Medium" : "Low";
  return {
    headline: "Launch a tiny experiment",
    category: "Adaptive Intelligence",
    confidence,
    narrative,
    actions,
    affirmation: "Iteration compounds. Data from one micro-test fuels the next evolution."
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      inputs?: DayInputs;
      tasks?: Task[];
      ideas?: Idea[];
    };
    if (!body.inputs) {
      return NextResponse.json({ error: "Missing inputs" }, { status: 400 });
    }

    const inputs = body.inputs;
    const tasks = Array.isArray(body.tasks) ? body.tasks : [];
    const ideas = Array.isArray(body.ideas) ? body.ideas : [];

    const insights: Insight[] = [
      generateFocusInsight(inputs, tasks, ideas),
      generateRecoveryInsight(inputs),
      generateExperimentInsight(tasks, ideas, inputs)
    ];

    return NextResponse.json({ insights });
  } catch (error) {
    console.error("AI route failed", error);
    const fallback: Insight[] = [
      {
        headline: "Re-ground in your baseline",
        category: "System",
        confidence: "Low",
        narrative:
          "The generator could not complete the synthesis. Re-run in a moment or refresh your inputs before trying again.",
        actions: [
          "Confirm your primary focus, win, and friction fields are populated",
          "Cycle the most important task into motion manually",
          "Take three expansive breaths to reset posture and clarity"
        ],
        affirmation: "Control what you can: intention, attention, and recovery."
      }
    ];
    return NextResponse.json({ insights: fallback }, { status: 200 });
  }
}
