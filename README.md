# DocuMind AI – Document Summary Assistant

DocuMind AI is an AI-powered document processing application that allows users to upload PDF and image documents, extract their text, generate intelligent summaries, identify key points, and receive improvement suggestions.

The application provides a simple and user-friendly interface for converting lengthy documents into clear and useful insights.

---

## Features

- Upload PDF, PNG, JPG, and JPEG documents
- Drag-and-drop file upload
- Maximum file size validation of 10 MB
- Extract text from uploaded documents
- AI-powered document summarization
- Choose summary length:
  - Short
  - Medium
  - Long
- Identify important key points
- Generate improvement suggestions
- View extracted raw text
- Copy generated summaries
- Download summaries as `.txt` files
- Processing status with multiple stages
- Error handling and validation
- Responsive dark-themed UI

---

## Tech Stack

### Frontend

- React.js
- JavaScript
- Axios
- HTML5
- CSS3

### Backend

- Node.js
- Express.js
- REST API

### AI / Document Processing

- AI-based text summarization
- OCR for image-based documents
- PDF text extraction

---

## Project Architecture

```text
User
  |
  v
React Frontend
  |
  |  Upload Document
  v
Axios
  |
  |  HTTP POST Request
  v
Express.js Backend
  |
  +--------------------+
  |                    |
  v                    v
PDF Parser             OCR
  |                    |
  +---------+----------+
            |
            v
       Extracted Text
            |
            v
       AI Processing
            |
            v
   Summary + Key Points
   + Improvement Suggestions
            |
            v
       React Frontend
            |
            v
        User Results