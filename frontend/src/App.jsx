import { useState, useRef } from "react";
import axios from "axios";

const LENGTHS = ["short", "medium", "long"];

const STAGES = [
  "Uploading document",
  "Extracting text",
  "Analyzing structure",
  "Writing summary",
];

export default function App() {
  const [file, setFile] = useState(null);
  const [summaryLength, setSummaryLength] = useState("medium");
  const [loading, setLoading] = useState(false);
  const [stageIndex, setStageIndex] = useState(-1);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [extractedText, setExtractedText] = useState("");
  const [summary, setSummary] = useState("");
  const [keyPoints, setKeyPoints] = useState([]);
  const [improvementSuggestions, setImprovementSuggestions] = useState([]);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [textOpen, setTextOpen] = useState(false);

  const fileInputRef = useRef(null);

  // --------------------------------------------------
  // File validation
  // --------------------------------------------------

  const handleSelectedFile = (selectedFile) => {
    if (!selectedFile) return;

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/jpg",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      setMessage(
        "Unsupported format. Please upload a PDF, PNG, JPG or JPEG."
      );
      setIsError(true);
      return;
    }

    const maxSize = 10 * 1024 * 1024;

    if (selectedFile.size > maxSize) {
      setMessage("File is too large. Maximum size is 10 MB.");
      setIsError(true);
      return;
    }

    setFile(selectedFile);
    setMessage("");
    setIsError(false);
    setSummary("");
    setKeyPoints([]);
    setImprovementSuggestions([]);
    setExtractedText("");
    setStageIndex(-1);
    setTextOpen(false);
  };

  // --------------------------------------------------
  // Drag and drop
  // --------------------------------------------------

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();

    setIsDragging(false);

    const droppedFile = e.dataTransfer.files?.[0];

    if (droppedFile) {
      handleSelectedFile(droppedFile);
    }
  };

  // --------------------------------------------------
  // Generate summary
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    if (event) event.preventDefault();

    if (!file) {
      setMessage("Please upload a document first.");
      setIsError(true);
      return;
    }

    setLoading(true);
    setMessage("");
    setIsError(false);

    setSummary("");
    setKeyPoints([]);
    setImprovementSuggestions([]);
    setExtractedText("");

    setStageIndex(0);

    try {
      const formData = new FormData();

      formData.append("document", file);
      formData.append("summaryLength", summaryLength);

      setStageIndex(1);

      setStageIndex(2);

      const response = await axios.post(
        "http://localhost:5000/api/summarize",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setStageIndex(3);

      setExtractedText(response.data.text || "");
      setSummary(response.data.summary || "");
      setKeyPoints(response.data.keyPoints || []);
      setImprovementSuggestions(
        response.data.improvementSuggestions || []
      );

      setMessage(
        response.data.message || "Document processed successfully."
      );

      setIsError(false);
      setStageIndex(4);
    } catch (error) {
      console.error("Document processing error:", error);

      setMessage(
        error.response?.data?.message ||
          "Unable to process the document. Please try again."
      );

      setIsError(true);
      setStageIndex(-1);
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // Copy summary
  // --------------------------------------------------

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary);

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error(error);

      setMessage("Could not copy the summary.");
      setIsError(true);
    }
  };

  // --------------------------------------------------
  // Download summary
  // --------------------------------------------------

  const downloadSummary = () => {
    const content = `DOCUMENT SUMMARY
==============================

DOCUMENT
${file?.name || "Unknown document"}

SUMMARY LENGTH
${summaryLength}

SUMMARY
==============================

${summary}


KEY POINTS
==============================

${keyPoints
  .map((point, index) => `${index + 1}. ${point}`)
  .join("\n")}


IMPROVEMENT SUGGESTIONS
==============================

${improvementSuggestions
  .map((suggestion, index) => `${index + 1}. ${suggestion}`)
  .join("\n")}
`;

    const blob = new Blob([content], {
      type: "text/plain",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    const baseName = (file?.name || "document")
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9-_]/g, "_");

    link.download = `${baseName}_summary.txt`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  // --------------------------------------------------
  // Helpers
  // --------------------------------------------------

  const getFileType = () => {
    if (!file) return "";

    return file.type === "application/pdf" ? "PDF" : "IMAGE";
  };

  const formatFileSize = (size) => {
    return size < 1024 * 1024
      ? `${(size / 1024).toFixed(0)} KB`
      : `${(size / 1024 / 1024).toFixed(2)} MB`;
  };

  const hasResults =
    summary ||
    keyPoints.length > 0 ||
    improvementSuggestions.length > 0;

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="dm-app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');

        .dm-app,
        .dm-app * {
          box-sizing: border-box;
        }

        .dm-app {
          --bg: #0B0910;
          --panel: #15121F;
          --panel-alt: #100D18;
          --border: #27233A;
          --border-soft: #231E2C;

          --text-hi: #F7F3FC;
          --text-mid: #AAA0B5;
          --text-lo: #8F879B;
          --text-faint: #62596D;

          --pink: #D946EF;
          --violet: #8B5CF6;
          --indigo: #6366F1;
          --lilac: #C084FC;

          --success: #5EE79A;
          --error: #F29AAA;
          --warning: #FACC15;

          min-height: 100vh;
          width: 100%;

          background: var(--bg);
          color: var(--text-hi);

          font-family: 'DM Sans', sans-serif;

          position: relative;
          overflow-x: hidden;
        }

        .heading-font {
          font-family: 'Plus Jakarta Sans', sans-serif;
        }

        /* ---------- ambient background ---------- */

        .glow-field {
          position: fixed;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
          z-index: 0;
        }

        .glow-a {
          position: absolute;
          top: -160px;
          left: -160px;
          width: 500px;
          height: 500px;
          border-radius: 999px;
          filter: blur(140px);
          opacity: 0.12;
          background: var(--pink);
        }

        .glow-b {
          position: absolute;
          top: 35%;
          right: -160px;
          width: 500px;
          height: 500px;
          border-radius: 999px;
          filter: blur(150px);
          opacity: 0.10;
          background: var(--indigo);
        }

        /* ---------- layout ---------- */

        .container {
          position: relative;
          z-index: 1;
          max-width: 960px;
          margin: 0 auto;
          padding: 0 20px;
        }

        .navbar {
          border-bottom: 1px solid #211D2B;
          position: relative;
          z-index: 1;
        }

        .navbar-inner {
          max-width: 960px;
          margin: 0 auto;
          padding: 0 20px;
          height: 72px;

          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .brand-name {
          font-weight: 700;
          font-size: 15px;
          letter-spacing: -0.01em;
          margin: 0;
        }

        .brand-sub {
          font-size: 10px;
          color: var(--text-faint);
          letter-spacing: 0.15em;
          text-transform: uppercase;
          margin: 2px 0 0;
        }

        .navbar-tag {
          display: none;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: var(--text-lo);
        }

        .dot {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: var(--violet);
        }

        @media (min-width: 640px) {
          .navbar-tag {
            display: flex;
          }
        }

        /* ---------- hero ---------- */

        .hero {
          max-width: 720px;
          margin: 48px auto 44px;
          text-align: left;
        }

        .eyebrow {
          display: inline-flex;
          align-items: center;

          padding: 6px 14px;
          border-radius: 999px;

          border: 1px solid #30293B;
          background: #13101A;

          color: var(--text-mid);
          font-size: 12px;

          margin-bottom: 18px;
        }

        .hero h1 {
          font-size: 2.1rem;
          line-height: 1.12;
          font-weight: 700;
          letter-spacing: -0.03em;
          margin: 0;
        }

        @media (min-width: 640px) {
          .hero h1 {
            font-size: 3.2rem;
          }
        }

        .grad-text {
          background: linear-gradient(
            90deg,
            #E879F9,
            #A78BFA,
            #818CF8
          );

          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .hero p {
          margin: 18px 0 0;
          color: var(--text-lo);
          font-size: 15.5px;
          line-height: 1.7;
          max-width: 560px;
        }

        /* ---------- cards ---------- */

        .card {
          border-radius: 16px;
          border: 1px solid var(--border);
          background: var(--panel);
          box-shadow: 0 20px 60px rgba(0,0,0,0.22);
        }

        .card-pad {
          padding: 20px;
        }

        @media (min-width: 640px) {
          .card-pad {
            padding: 24px;
          }
        }

        .grid-upload {
          display: grid;
          grid-template-columns: 1fr;
          gap: 20px;
          margin-top: 4px;
        }

        @media (min-width: 1024px) {
          .grid-upload {
            grid-template-columns: 1.5fr 0.8fr;
          }
        }

        .row-between {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .card-title {
          font-weight: 600;
          font-size: 14px;
          margin: 0;
        }

        .card-subtitle {
          font-size: 12px;
          color: var(--text-faint);
          margin: 4px 0 0;
        }

        .meta-tag {
          font-size: 11px;
          color: #655D70;
        }

        /* ---------- dropzone ---------- */

        .dropzone {
          margin-top: 20px;

          min-height: 300px;

          border-radius: 12px;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;

          text-align: center;
          padding: 24px;

          cursor: pointer;

          border: 1.5px dashed #40394D;
          background: #11101A;

          transition:
            border-color .2s ease,
            background .2s ease;
        }

        .dropzone.dragging {
          border-color: var(--lilac);
          background: #171322;
        }

        .dz-title {
          font-weight: 600;
          font-size: 17px;
          margin: 0;
        }

        .dz-sub {
          font-size: 14px;
          color: #756D81;
          margin: 8px 0 0;
        }

        .browse-btn {
          margin-top: 18px;

          padding: 10px 20px;

          border-radius: 8px;

          border: 1px solid #40364C;
          background: #1A1523;

          color: #D5C9E2;

          font-size: 14px;
          font-weight: 500;

          cursor: pointer;

          transition: background .15s ease;
        }

        .browse-btn:hover {
          background: #211B2B;
        }

        .dz-formats {
          font-size: 11px;
          color: #5E5668;
          margin-top: 18px;
        }

        .visually-hidden {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0 0 0 0);
          white-space: nowrap;
        }

        /* ---------- document status ---------- */

        .doc-empty {
          height: 230px;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;

          text-align: center;
        }

        .doc-empty p:first-of-type {
          font-size: 14px;
          color: #716879;
          margin: 16px 0 0;
        }

        .doc-empty p:last-of-type {
          font-size: 12px;
          color: #504A58;
          margin: 4px 0 0;
        }

        .ready-pill {
          display: flex;
          align-items: center;
          gap: 6px;

          font-size: 12px;
          color: #7EE2A8;
        }

        .ready-dot {
          width: 6px;
          height: 6px;

          border-radius: 999px;

          background: #5EE79A;
        }

        .doc-name {
          margin-top: 18px;

          font-size: 14px;
          font-weight: 600;

          color: #EEE8F5;

          word-break: break-word;
        }

        .doc-meta {
          display: flex;
          align-items: center;
          gap: 8px;

          margin-top: 8px;

          font-size: 12px;
          color: #756D81;
        }

        .doc-status-block {
          margin-top: 30px;
          padding-top: 18px;

          border-top: 1px solid var(--border-soft);
        }

        .doc-status-label {
          font-size: 11px;

          text-transform: uppercase;
          letter-spacing: 0.08em;

          color: #62596D;
        }

        .doc-status-row {
          display: flex;
          align-items: center;
          gap: 8px;

          margin-top: 10px;
        }

        .doc-status-text {
          font-size: 14px;
          color: #B8AFBF;
        }

        .remove-btn {
          margin-top: 26px;

          background: none;
          border: none;

          padding: 0;

          font-size: 12px;
          color: #817688;

          cursor: pointer;
        }

        .remove-btn:hover {
          color: #F38BA5;
        }

        /* ---------- controls ---------- */

        .controls-row {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        @media (min-width: 640px) {
          .controls-row {
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
          }
        }

        .segmented {
          display: flex;

          background: #0F0D15;
          border: 1px solid #2A2532;

          border-radius: 10px;

          padding: 4px;
        }

        .segmented button {
          min-width: 90px;

          padding: 10px 16px;

          border-radius: 8px;

          font-size: 14px;
          font-weight: 500;

          text-transform: capitalize;

          background: transparent;
          border: 1px solid transparent;

          color: #766E80;

          cursor: pointer;

          transition: all .15s ease;
        }

        @media (min-width: 640px) {
          .segmented button {
            min-width: 105px;
          }
        }

        .segmented button.active {
          background: #2B213B;
          color: #E8D7FF;
          border-color: #493760;
        }

        .segmented button:not(.active):hover {
          color: #BEB4C8;
        }

        .run-btn {
          margin-top: 24px;

          width: 100%;
          height: 48px;

          border-radius: 10px;
          border: none;

          font-weight: 600;
          font-size: 14px;

          color: white;

          cursor: pointer;

          box-shadow: 0 12px 35px rgba(139,92,246,0.25);

          transition:
            box-shadow .2s ease,
            opacity .2s ease;
        }

        .run-btn:hover:not(:disabled) {
          box-shadow: 0 16px 45px rgba(139,92,246,0.35);
        }

        .run-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          box-shadow: none;
        }

        /* ---------- progress ---------- */

        .progress-top {
          display: flex;
          align-items: center;
          justify-content: space-between;

          margin-bottom: 20px;
        }

        .progress-frac {
          font-size: 12px;
          color: #8F7BA7;
        }

        .progress-track {
          height: 6px;

          border-radius: 999px;

          background: #25202D;

          overflow: hidden;

          margin-bottom: 24px;
        }

        .progress-fill {
          height: 100%;

          border-radius: 999px;

          background: linear-gradient(
            90deg,
            var(--pink),
            var(--violet),
            var(--indigo)
          );

          transition: width .5s ease;
        }

        .stage-grid {
          display: grid;

          grid-template-columns: repeat(2, 1fr);

          gap: 14px;
        }

        @media (min-width: 640px) {
          .stage-grid {
            grid-template-columns: repeat(4, 1fr);
          }
        }

        .stage {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        @media (min-width: 640px) {
          .stage {
            flex-direction: column;
            align-items: flex-start;
          }
        }

        .stage-dot {
          width: 24px;
          height: 24px;

          border-radius: 999px;

          display: flex;
          align-items: center;
          justify-content: center;

          flex-shrink: 0;

          background: #25202D;
        }

        .stage-dot.reached {
          background: var(--violet);
        }

        .stage-pulse {
          width: 8px;
          height: 8px;

          border-radius: 999px;

          background: white;

          animation: pulse 1.2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }

          50% {
            opacity: 0.35;
          }
        }

        .stage-label {
          font-size: 12px;
          color: #5C5565;
        }

        .stage-label.reached {
          color: #C9C0D3;
        }

        /* ---------- message ---------- */

        .message {
          margin-top: 20px;

          padding: 16px 20px;

          border-radius: 12px;

          border: 1px solid;

          display: flex;
          align-items: center;

          gap: 12px;

          font-size: 14px;
        }

        .message.error {
          background: #211218;
          border-color: #4B2632;
          color: #F29AAA;
        }

        .message.success {
          background: #122019;
          border-color: #244433;
          color: #8BE0AF;
        }

        /* ---------- results ---------- */

        .results {
          margin-top: 48px;

          display: flex;
          flex-direction: column;

          gap: 24px;
        }

        .results-top {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;

          margin-bottom: 4px;
        }

        .results-eyebrow {
          font-size: 11px;

          text-transform: uppercase;
          letter-spacing: 0.18em;

          color: #786C86;

          margin: 0;
        }

        .results-title {
          font-size: 1.5rem;
          font-weight: 700;

          margin: 4px 0 0;
        }

        .results-tag {
          display: none;

          font-size: 12px;
          color: #62596C;
        }

        @media (min-width: 640px) {
          .results-tag {
            display: block;
          }
        }

        .result-head {
          display: flex;
          flex-direction: column;

          gap: 16px;

          padding-bottom: 20px;

          border-bottom: 1px solid var(--border-soft);
        }

        @media (min-width: 640px) {
          .result-head {
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
          }
        }

        .result-head-left {
          display: flex;
          align-items: center;

          gap: 12px;
        }

        .result-title {
          font-weight: 600;
          font-size: 15px;

          margin: 0;
        }

        .result-sub {
          font-size: 12px;
          color: #6F6678;

          margin: 3px 0 0;

          text-transform: capitalize;
        }

        .result-actions {
          display: flex;
          gap: 8px;
        }

        .ghost-btn {
          height: 36px;

          padding: 0 14px;

          border-radius: 8px;

          border: 1px solid #322C3B;

          background: transparent;

          color: #AAA0B5;

          font-size: 12px;

          display: flex;
          align-items: center;
          justify-content: center;

          cursor: pointer;

          transition: all .15s ease;
        }

        .ghost-btn:hover {
          color: white;
          background: #211B29;
        }

        .summary-text {
          margin-top: 22px;

          color: #D2C8DC;

          font-size: 15px;
          line-height: 1.75;

          white-space: pre-line;
        }

        .point-list {
          margin: 22px 0 0;

          padding: 0;

          list-style: none;

          display: flex;
          flex-direction: column;

          gap: 10px;
        }

        .point-item {
          display: flex;
          align-items: flex-start;

          gap: 12px;

          font-size: 14px;
          color: #D2C8DC;

          background: var(--panel-alt);

          padding: 14px;

          border-radius: 12px;

          border: 1px solid var(--border-soft);
        }

        .point-bullet {
          width: 8px;
          height: 8px;

          border-radius: 999px;

          margin-top: 6px;

          flex-shrink: 0;

          background: var(--violet);
        }

        .point-bullet.warn {
          background: var(--warning);
        }

        .extract-toggle {
          width: 100%;

          display: flex;
          align-items: center;
          justify-content: space-between;

          background: none;
          border: none;

          padding: 0;

          text-align: left;

          cursor: pointer;

          color: inherit;
        }

        .extract-body {
          margin-top: 22px;

          padding-top: 18px;

          border-top: 1px solid var(--border-soft);
        }

        .extract-pre {
          padding: 16px;

          border-radius: 12px;

          background: var(--bg);

          border: 1px solid var(--border-soft);

          font-size: 12px;

          color: #AAA0B5;

          font-family: 'DM Sans', monospace;

          line-height: 1.7;

          max-height: 384px;

          overflow-y: auto;

          white-space: pre-wrap;
        }

        .chevron-text {
          color: #8F879B;
          font-size: 18px;

          transition: transform .2s ease;
        }

        .chevron-text.open {
          transform: rotate(90deg);
        }

        .fade-in {
          animation: fadeIn .35s ease-out;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .extract-pre::-webkit-scrollbar {
          width: 7px;
        }

        .extract-pre::-webkit-scrollbar-track {
          background: transparent;
        }

        .extract-pre::-webkit-scrollbar-thumb {
          background: #352E42;
          border-radius: 10px;
        }

        .main-pad {
          padding: 48px 0 72px;
        }

        @media (min-width: 640px) {
          .main-pad {
            padding: 64px 0 80px;
          }
        }
      `}</style>

      {/* Background */}
      <div className="glow-field">
        <div className="glow-a" />
        <div className="glow-b" />
      </div>

      {/* Navbar */}

      <nav className="navbar">
        <div className="navbar-inner">
          <div>
            <p className="brand-name heading-font">
              DocuMind
            </p>

            <p className="brand-sub">
              AI Document Assistant
            </p>
          </div>

          <div className="navbar-tag">
            <span className="dot" />
            PDF &amp; Image Analysis
          </div>
        </div>
      </nav>

      {/* Main */}

      <main className="container main-pad">

        {/* Hero */}

        <section className="hero">

          <div className="eyebrow">
            Intelligent document summarization
          </div>

          <h1 className="heading-font">
            Turn long documents into{" "}
            <span className="grad-text">
              clear insights.
            </span>
          </h1>

          <p>
            Upload a PDF or image and let AI extract the content,
            summarize the important information, identify key points,
            and suggest areas for improvement.
          </p>

        </section>

        {/* Upload + Document Status */}

        <section className="grid-upload">

          {/* Upload */}

          <div className="card card-pad">

            <div className="row-between">

              <div>
                <p className="card-title heading-font">
                  Upload document
                </p>

                <p className="card-subtitle">
                  Choose a file to analyze
                </p>
              </div>

              <div className="meta-tag">
                MAX 10 MB
              </div>

            </div>

            <div
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`dropzone${
                isDragging ? " dragging" : ""
              }`}
            >

              <h3 className="dz-title heading-font">
                {isDragging
                  ? "Drop your document here"
                  : "Drag & drop your document"}
              </h3>

              <p className="dz-sub">
                or choose a file from your computer
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="browse-btn"
              >
                Browse files
              </button>

              <p className="dz-formats">
                PDF · PNG · JPG · JPEG
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                className="visually-hidden"
                onChange={(e) => {
                  handleSelectedFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />

            </div>

          </div>

          {/* Document Status */}

          <div className="card card-pad">

            <div className="row-between">

              <div>
                <p className="card-title heading-font">
                  Document
                </p>

                <p className="card-subtitle">
                  Current upload
                </p>
              </div>

              {file && (
                <div className="ready-pill">
                  <span className="ready-dot" />
                  Ready
                </div>
              )}

            </div>

            {file ? (

              <div>

                <p className="doc-name">
                  {file.name}
                </p>

                <div className="doc-meta">

                  <span>
                    {getFileType()}
                  </span>

                  <span>•</span>

                  <span>
                    {formatFileSize(file.size)}
                  </span>

                </div>

                <div className="doc-status-block">

                  <p className="doc-status-label">
                    Status
                  </p>

                  <div className="doc-status-row">

                    <span className="ready-dot" />

                    <span className="doc-status-text">
                      Ready for analysis
                    </span>

                  </div>

                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setMessage("");
                    setSummary("");
                    setKeyPoints([]);
                    setImprovementSuggestions([]);
                    setExtractedText("");
                    setStageIndex(-1);
                  }}
                  className="remove-btn"
                >
                  Remove document
                </button>

              </div>

            ) : (

              <div className="doc-empty">

                <p>
                  No document selected
                </p>

                <p>
                  Upload a document to get started
                </p>

              </div>

            )}

          </div>

        </section>

        {/* Controls */}

        <div
          className="card card-pad"
          style={{ marginTop: 20 }}
        >

          <div className="controls-row">

            <div>

              <p className="card-title heading-font">
                Summary length
              </p>

              <p className="card-subtitle">
                Choose how detailed the generated summary should be.
              </p>

            </div>

            <div className="segmented">

              {LENGTHS.map((length) => (

                <button
                  key={length}
                  type="button"
                  onClick={() => setSummaryLength(length)}
                  className={
                    summaryLength === length
                      ? "active"
                      : ""
                  }
                >
                  {length}
                </button>

              ))}

            </div>

          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!file || loading}
            className="run-btn heading-font"
            style={{
              background:
                !file || loading
                  ? "#292331"
                  : "linear-gradient(90deg,#A855F7,#7C3AED)",
            }}
          >
            {loading
              ? "Generating summary..."
              : "Generate summary"}
          </button>

        </div>

        {/* Progress */}

        {(loading || stageIndex >= 0) && !message && (

          <div
            className="card card-pad fade-in"
            style={{ marginTop: 20 }}
          >

            <div className="progress-top">

              <div>

                <p className="card-title heading-font">
                  Processing document
                </p>

                <p className="card-subtitle">
                  Please wait while the AI analyzes your file.
                </p>

              </div>

              <span className="progress-frac">
                {Math.min(stageIndex + 1, 4)}/4
              </span>

            </div>

            <div className="progress-track">

              <div
                className="progress-fill"
                style={{
                  width: `${Math.min(
                    ((stageIndex + 1) / 4) * 100,
                    100
                  )}%`,
                }}
              />

            </div>

            <div className="stage-grid">

              {STAGES.map((stage, index) => {

                const reached = stageIndex >= index;
                const active =
                  loading && stageIndex === index;

                return (

                  <div
                    key={stage}
                    className="stage"
                  >

                    <div
                      className={`stage-dot${
                        reached ? " reached" : ""
                      }`}
                    >
                      {reached && !active && "✓"}

                      {active && (
                        <span className="stage-pulse" />
                      )}
                    </div>

                    <span
                      className={`stage-label${
                        reached ? " reached" : ""
                      }`}
                    >
                      {stage}
                    </span>

                  </div>

                );
              })}

            </div>

          </div>

        )}

        {/* Status message */}

        {!loading && message && (

          <div
            className={`message ${
              isError ? "error" : "success"
            }`}
          >

            <span>
              {isError ? "Error:" : "Success:"}
            </span>

            <span>
              {message}
            </span>

          </div>

        )}

        {/* Results */}

        {hasResults && (

          <div className="results">

            <div className="results-top">

              <div>

                <p className="results-eyebrow">
                  Analysis results
                </p>

                <h2 className="results-title heading-font">
                  Document insights
                </h2>

              </div>

              <span className="results-tag">
                AI generated
              </span>

            </div>

            {/* Summary */}

            {summary && (

              <div className="card card-pad fade-in">

                <div className="result-head">

                  <div>

                    <h3 className="result-title heading-font">
                      Summary
                    </h3>

                    <p className="result-sub">
                      {summaryLength} summary
                    </p>

                  </div>

                  <div className="result-actions">

                    <button
                      type="button"
                      onClick={copySummary}
                      className="ghost-btn"
                    >
                      {copied ? "Copied" : "Copy"}
                    </button>

                    <button
                      type="button"
                      onClick={downloadSummary}
                      className="ghost-btn"
                    >
                      Download
                    </button>

                  </div>

                </div>

                <div className="summary-text">
                  {summary}
                </div>

              </div>

            )}

            {/* Key Points */}

            {keyPoints.length > 0 && (

              <div className="card card-pad fade-in">

                <div
                  style={{
                    paddingBottom: 20,
                    borderBottom:
                      "1px solid var(--border-soft)",
                  }}
                >

                  <h3 className="result-title heading-font">
                    Key Points
                  </h3>

                </div>

                <ul className="point-list">

                  {keyPoints.map((point, index) => (

                    <li
                      key={index}
                      className="point-item"
                    >

                      <span className="point-bullet" />

                      <span>
                        {point}
                      </span>

                    </li>

                  ))}

                </ul>

              </div>

            )}

            {/* Improvement Suggestions */}

            {improvementSuggestions.length > 0 && (

              <div className="card card-pad fade-in">

                <div
                  style={{
                    paddingBottom: 20,
                    borderBottom:
                      "1px solid var(--border-soft)",
                  }}
                >

                  <h3 className="result-title heading-font">
                    Improvement Suggestions
                  </h3>

                </div>

                <ul className="point-list">

                  {improvementSuggestions.map(
                    (suggestion, index) => (

                      <li
                        key={index}
                        className="point-item"
                      >

                        <span className="point-bullet warn" />

                        <span>
                          {suggestion}
                        </span>

                      </li>

                    )
                  )}

                </ul>

              </div>

            )}

            {/* Extracted Text */}

            {extractedText && (

              <div className="card card-pad fade-in">

                <button
                  type="button"
                  onClick={() =>
                    setTextOpen(!textOpen)
                  }
                  className="extract-toggle"
                >

                  <div>

                    <h3 className="result-title heading-font">
                      Extracted Raw Text
                    </h3>

                    <p
                      className="result-sub"
                      style={{
                        textTransform: "none",
                      }}
                    >
                      View document content extracted by OCR
                    </p>

                  </div>

                  <span
                    className={`chevron-text${
                      textOpen ? " open" : ""
                    }`}
                  >
                    ›
                  </span>

                </button>

                {textOpen && (

                  <div className="extract-body">

                    <pre className="extract-pre">
                      {extractedText}
                    </pre>

                  </div>

                )}

              </div>

            )}

          </div>

        )}

      </main>
    </div>
  );
}