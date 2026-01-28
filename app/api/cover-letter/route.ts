import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

// Ensure Node.js runtime for consistency
export const runtime = 'nodejs';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: Request) {
  try {
    // 1. Parse Body
    const body = await req.json();
    const { resumeText, jdText } = body;

    // 2. Validate Inputs (Prevents crash on .slice)
    if (!resumeText || !jdText) {
      console.error("Cover Letter Error: Missing Data", { resumeText: !!resumeText, jdText: !!jdText });
      return NextResponse.json(
        { error: "Resume text or Job Description is missing." }, 
        { status: 400 }
      );
    }

    // 3. Use the newer, faster model (same as your analysis route)
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
    Write a modern, punchy cover letter based on this Resume and JD. 
    Tone: Professional but not robotic. Confident.
    Length: Under 250 words.
    
    RESUME: ${resumeText.slice(0, 5000)}
    JD: ${jdText.slice(0, 2000)}
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    return NextResponse.json({ coverLetter: responseText });

  } catch (error: any) {
    // 4. Log the ACTUAL error so you can see it in your terminal
    console.error("Cover Letter API Failed:", error);
    
    return NextResponse.json(
      { error: error.message || "Failed to generate cover letter" }, 
      { status: 500 }
    );
  }
}