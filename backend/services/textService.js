const cleanText = (text) => {

    if (!text) {
        return "";
    }

    let cleanedText = text;

    // 1. Normalize Windows line endings
    cleanedText = cleanedText.replace(/\r\n/g, "\n");

    // 2. Remove excessive spaces
    cleanedText = cleanedText.replace(/[ \t]+/g, " ");

    // 3. Remove spaces at the beginning/end of lines
    cleanedText = cleanedText
        .split("\n")
        .map(line => line.trim())
        .join("\n");

    // 4. Replace 3+ consecutive line breaks with 2
    cleanedText = cleanedText.replace(/\n{3,}/g, "\n\n");

    // 5. Remove unnecessary special characters
    cleanedText = cleanedText.replace(/[^\S\n]+/g, " ");

    // 6. Remove leading/trailing whitespace
    cleanedText = cleanedText.trim();

    return cleanedText;
};

module.exports = {
    cleanText
};