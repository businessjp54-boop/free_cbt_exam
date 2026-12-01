import fs from "node:fs/promises";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("Missing GEMINI_API_KEY environment variable.");
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const prompt = `Create a daily IBPS/SBI banking prelims practice CBT question set for ${today}.
Return ONLY valid JSON with this exact structure:
{
  "date": "${today}",
  "title": "IBPS/SBI Prelims Daily CBT Practice (${today})",
  "durationMinutes": 20,
  "sections": [
    {
      "name": "Quantitative Aptitude",
      "questions": [
        {
          "id": 1,
          "question": "Question text",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "answerIndex": 0,
          "explanation": "Short step-by-step explanation"
        }
      ]
    }
  ]
}
Include 5 questions in Quantitative Aptitude, 5 in Reasoning Ability, and 5 in English Language.`;

const endpoint =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
  encodeURIComponent(apiKey);

const response = await fetch(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.7
    }
  })
});

if (!response.ok) {
  const errText = await response.text();
  console.error(`Gemini API error (${response.status}): ${errText}`);
  process.exit(1);
}

const data = await response.json();
const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
if (!rawText) {
  console.error("Empty response from Gemini API.");
  process.exit(1);
}

const parsedPaper = JSON.parse(rawText);
await fs.writeFile("daily-paper.json", JSON.stringify(parsedPaper, null, 2), "utf8");
console.log(`Successfully generated daily-paper.json for ${today}`);
