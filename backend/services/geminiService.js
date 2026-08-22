const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const generateSummary = async (text, summaryLength) => {

    try {

        // ===============================
        // Summary Length
        // ===============================

        let lengthInstruction = "";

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

        const response =
            await ai.models.generateContent({

                model: "gemini-2.5-flash",

                contents: prompt

            });


        // ===============================
        // Get response
        // ===============================

        let result =
            response.text.trim();


        // ===============================
        // Remove Markdown code fences
        // ===============================

        if (result.startsWith("```")) {

            result = result
                .replace(/```json/g, "")
                .replace(/```/g, "")
                .trim();

        }


        // ===============================
        // Parse JSON
        // ===============================

        const parsedResult =
            JSON.parse(result);


        return parsedResult;


    } catch (error) {

        console.error(
            "Gemini API error:",
            error
        );

        throw new Error(
            "Failed to generate document analysis."
        );
    }
};


module.exports = {
    generateSummary
};