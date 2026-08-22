const Tesseract = require("tesseract.js");

const extractTextFromImage = async (filePath) => {
    try {

        console.log("Starting OCR...");

        const result = await Tesseract.recognize(
            filePath,
            "eng",
            {
                logger: (info) => {

                    if (info.status === "recognizing text") {

                        console.log(
                            `OCR Progress: ${Math.round(
                                info.progress * 100
                            )}%`
                        );

                    }

                }
            }
        );

        console.log("OCR completed successfully.");

        return result.data.text;

    } catch (error) {

        console.error(
            "OCR extraction error:",
            error
        );

        throw new Error(
            "Failed to extract text from image."
        );
    }
};

module.exports = {
    extractTextFromImage
};