import fs from "node:fs";

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error("Missing GEMINI_API_KEY");
  process.exit(1);
}

// Get today's date in IST (YYYY-MM-DD)
const istDate = new Date(Date.now() + 5.5 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10);

const EXAM_TYPES = [
  {
    key: "demo",
    label: "Daily Quick Drill (Clerk / Speed)",
    difficulty: "Easy-Moderate",
    counts: { quant: 5, reasoning: 5, english: 5 }
  },
  {
    key: "custom25",
    label: "Daily 75-Q Practice Mock",
    difficulty: "Moderate (Exact Prelims)",
    counts: { quant: 10, reasoning: 10, english: 10 }
  },
  {
    key: "prelims",
    label: "Daily IBPS / SBI PO Prelims",
    difficulty: "Moderate-Tough",
    counts: { quant: 12, reasoning: 12, english: 10 }
  }
];

const SCHEMA = {
  type: "OBJECT",
  properties: {
    quant: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          topic: { type: "STRING" },
          passage: { type: "STRING" },
          stem: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correct: { type: "INTEGER" },
          explanation: { type: "STRING" }
        },
        required: ["topic", "stem", "options", "correct", "explanation"]
      }
    },
    reasoning: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          topic: { type: "STRING" },
          passage: { type: "STRING" },
          stem: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correct: { type: "INTEGER" },
          explanation: { type: "STRING" }
        },
        required: ["topic", "stem", "options", "correct", "explanation"]
      }
    },
    english: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          topic: { type: "STRING" },
          passage: { type: "STRING" },
          stem: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correct: { type: "INTEGER" },
          explanation: { type: "STRING" }
        },
        required: ["topic", "stem", "options", "correct", "explanation"]
      }
    }
  },
  required: ["quant", "reasoning", "english"]
};

async function generateForExam(exam) {
  const prompt = `Date: ${istDate}. Generate a completely fresh, non-repeating Indian banking exam paper for "${exam.label}" at "${exam.difficulty}" difficulty.
Create ${exam.counts.quant} Quantitative Aptitude questions, ${exam.counts.reasoning} Reasoning Ability questions, and ${exam.counts.english} English Language questions.
Mix topics well (Simplification, Number Series, Quadratic, DI, Arithmetic; Syllogism, Inequality, Seating Puzzle, Blood Relation, Coding; Reading Comprehension, Error Spotting, Cloze Test, Para Jumbles).
Every question MUST have 5 options, a verified correct index (0 to 4), and a clear step-by-step explanation for self-study students.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: SCHEMA
        }
      })
    }
  );

  if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  const parsed = JSON.parse(raw);

  for (const sec of ["quant", "reasoning", "english"]) {
    parsed[sec] = (parsed[sec] || []).filter(
      (q) => Array.isArray(q.options) && q.options.length === 5 && q.correct >= 0 && q.correct <= 4
    );
  }
  return parsed;
}

async function main() {
  const output = { date: istDate, papers: {} };
  for (const exam of EXAM_TYPES) {
    console.log(`Generating ${exam.key}...`);
    output.papers[exam.key] = await generateForExam(exam);
  }
  fs.writeFileSync("daily-paper.json", JSON.stringify(output, null, 2));
  console.log(`Saved daily-paper.json for ${istDate}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});