const { GoogleGenAI } = require("@google/genai");

const apiKey = process.env.GEMINI_API_KEY;

console.log(
  "Gemini API key loaded:",
  apiKey ? `YES (${apiKey.length} characters)` : "NO"
);

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing from environment variables.");
}

const ai = new GoogleGenAI({
  apiKey: apiKey,
});

const generateSummary = async (text, summaryLength) => {
  try {
    // ===============================
    // Summary Length
    // ===============================

    let lengthInstruction;

    if (summaryLength === "short") {
      lengthInstruction = `
Create a very concise summary in approximately
3-5 sentences.
`;
    } else if (summaryLength === "long") {
      lengthInstruction = `
Create a detailed summary covering the major
ideas, important details, findings, conclusions,
names, dates and significant information.
`;
    } else {
      lengthInstruction = `
Create a medium-length summary in approximately
1-2 paragraphs covering the main ideas and
important supporting information.
`;
    }

    // ===============================
    // Prompt
    // ===============================

    const prompt = `
You are an AI document summarization assistant.

Analyze the document and provide:

1. A summary
2. The most important key points
3. Useful improvement suggestions

${lengthInstruction}

For improvement suggestions:
- Base suggestions only on the content of the document.
- Identify missing information, unclear sections,
  weak explanations, or areas that could be improved.
- Do not invent facts.
- Make suggestions practical and specific.
- If the document is already strong, suggest ways
  to make it even better.

Important instructions:

- Only use information present in the document.
- Do not invent facts.
- Preserve important names, dates and numbers.
- Keep the information accurate.
- Use clear and simple language.
- Do not mention that you are an AI.

Return ONLY valid JSON.

Use exactly this structure:

{
  "summary": "The document summary goes here.",
  "keyPoints": [
    "Important point 1",
    "Important point 2",
    "Important point 3"
  ],
  "improvementSuggestions": [
    "Improvement suggestion 1",
    "Improvement suggestion 2",
    "Improvement suggestion 3"
  ]
}

DOCUMENT:

${text}
`;

    // ===============================
    // Gemini API
    // ===============================

    console.log("Calling Gemini API...");
    console.log("Model: gemini-2.5-flash");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    // ===============================
    // Get Response
    // ===============================

    if (!response) {
      throw new Error("Gemini returned an empty response.");
    }

    let result = response.text;

    if (!result) {
      throw new Error("Gemini returned no text.");
    }

    result = result.trim();

    console.log("Gemini response received.");

    // ===============================
    // Remove Markdown Code Fences
    // ===============================

    if (result.startsWith("```")) {
      result = result
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
    }

    // ===============================
    // Parse JSON
    // ===============================

    let parsedResult;

    try {
      parsedResult = JSON.parse(result);
    } catch (jsonError) {
      console.error("Gemini returned invalid JSON.");
      console.error("Raw Gemini response:");
      console.error(result);

      throw new Error("Gemini returned invalid JSON.");
    }

    // ===============================
    // Validate Response Structure
    // ===============================

    if (
      !parsedResult ||
      typeof parsedResult.summary !== "string" ||
      !Array.isArray(parsedResult.keyPoints) ||
      !Array.isArray(parsedResult.improvementSuggestions)
    ) {
      throw new Error(
        "Gemini response does not match the expected format."
      );
    }

    return parsedResult;
  } catch (error) {
    // ===============================
    // Detailed Error Logging
    // ===============================

    console.error("=================================");
    console.error("GEMINI API ERROR");
    console.error("=================================");

    console.error("Message:", error.message);

    if (error.status) {
      console.error("Status:", error.status);
    }

    if (error.code) {
      console.error("Code:", error.code);
    }

    if (error.response) {
      console.error("Response:", error.response);
    }

    console.error("Full error:", error);

    throw new Error(
      `Failed to generate document analysis: ${error.message}`
    );
  }
};

module.exports = {
  generateSummary,
};