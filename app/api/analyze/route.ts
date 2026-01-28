import { GoogleGenerativeAI } from "@google/generative-ai";
import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { unstable_noStore as noStore } from 'next/cache';
import PDFParser from "pdf2json";

// FORCE NODE.JS RUNTIME
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const GEMINI_MODEL = "gemini-2.5-flash"; 
const GROQ_MODEL = "llama-3.3-70b-versatile"; 

const SYSTEM_PROMPT = `
You are a Senior Technical Recruiter. Analyze the candidate.
OUTPUT STRICT JSON ONLY:
{
  "JD Match": "XX%",
  "MissingKeywords": ["skill1", "skill2"],
  "Profile Summary": "2-sentence verdict.",
  "ImprovementSuggestions": ["Actionable advice 1", "Actionable advice 2", "Actionable advice 3"],
  "CulturalFitScore": "XX%",
  "TechnicalDepthScore": "XX%"
}
`;

/**
 * Helper function to wrap the event-based pdf2json library in a Promise.
 */
const parsePdf = (buffer: Buffer): Promise<string> => {
  return new Promise((resolve, reject) => {
    // FIXED: Use 'true' instead of '1' to satisfy TypeScript
    const parser = new PDFParser(null, true);

    parser.on("pdfParser_dataError", (errData: any) => {
      console.error("PDF Parser Error:", errData.parserError);
      reject(errData.parserError);
    });

    parser.on("pdfParser_dataReady", () => {
      // getRawTextContent() is available when the second constructor arg is true
      const text = parser.getRawTextContent();
      resolve(text);
    });

    parser.parseBuffer(buffer);
  });
};

async function extractTextFromFile(file: File, buffer: Buffer): Promise<string> {
  try {
    if (file.type === "application/pdf") {
      const text = await parsePdf(buffer);
      return text;
    } 
    
    if (file.type.includes("word") || file.name.endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer: buffer });
      return result.value;
    }
    
    // Fallback for text files
    return buffer.toString("utf-8");
  } catch (e) {
    console.error("Text Extraction Failed:", e);
    return "";
  }
}

function cleanJson(text: string) {
  // Remove markdown code blocks if present
  return text.replace(/```json/g, "").replace(/```/g, "").trim();
}

export async function POST(req: Request) {
  noStore();
  try {
    const data = await req.formData();
    
    const resumeFile = data.get("file") as File; 
    let resumeText = data.get("resume_text") as string;
    const jdFile = data.get("jd_file") as File;
    let jdText = data.get("jd") as string;

    // 1. Process Resume File
    if (resumeFile && resumeFile.size > 0) {
        const buffer = Buffer.from(await resumeFile.arrayBuffer());
        const extracted = await extractTextFromFile(resumeFile, buffer);
        if (extracted) resumeText = extracted;
    }

    if (!resumeText) return NextResponse.json({ error: "Could not extract text from Resume" }, { status: 400 });

    // 2. Process JD File
    if (jdFile && jdFile.size > 0) {
      const buffer = Buffer.from(await jdFile.arrayBuffer());
      const extracted = await extractTextFromFile(jdFile, buffer);
      if (extracted) jdText = extracted;
    }

    if (!jdText) return NextResponse.json({ error: "Could not extract text from Job Description" }, { status: 400 });

    // 3. Clean Text to remove excessive whitespace/artifacts
    const cleanResume = resumeText.replace(/\s+/g, " ").trim();
    const cleanJD = jdText.replace(/\s+/g, " ").trim();

    const userMessage = `RESUME:\n${cleanResume.slice(0, 20000)}\n\nJOB DESCRIPTION:\n${cleanJD.slice(0, 5000)}`;

    let jsonResponse = null;

    // 4. Try Groq First
    try {
      const completion = await groq.chat.completions.create({
        messages: [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content: userMessage }],
        model: GROQ_MODEL,
        temperature: 0.1,
        response_format: { type: "json_object" }, 
      });
      jsonResponse = JSON.parse(completion.choices[0]?.message?.content || "{}");
    } catch (e) {
      console.warn("Groq failed, switching to Gemini...");
    }

    // 5. Fallback to Gemini
    if (!jsonResponse || Object.keys(jsonResponse).length === 0) {
      const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
      const result = await model.generateContent(`${SYSTEM_PROMPT}\n\n${userMessage}`);
      jsonResponse = JSON.parse(cleanJson(result.response.text()));
    }

    return NextResponse.json({
        ...jsonResponse,
        extractedResume: cleanResume,
        extractedJD: cleanJD
    });

  } catch (error) {
    console.error("API Handler Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}