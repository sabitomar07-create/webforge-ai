import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 120;

const FileSchema = z.object({
  path: z.string().min(1).max(120),
  content: z.string().max(60000)
});
const BodySchema = z.object({
  prompt: z.string().min(4).max(5000),
  files: z.array(FileSchema).max(20).optional()
});

const responseSchema = {
  type: "OBJECT",
  properties: {
    projectName: { type: "STRING", description: "Short name for the website project" },
    summary: { type: "STRING", description: "One sentence summary of the generated website" },
    files: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          path: { type: "STRING", description: "Relative file path, such as index.html, styles.css, or script.js" },
          content: { type: "STRING", description: "Complete file contents" }
        },
        required: ["path", "content"]
      }
    }
  },
  required: ["projectName", "summary", "files"]
};

const systemInstruction = `You are WebForge AI, an expert web product designer and frontend engineer.
Generate a complete, polished, responsive, multi-file website project.
Return JSON matching the supplied response schema. Do not return markdown.
Use plain HTML, CSS and vanilla JavaScript only. Do not use React, Next.js, npm packages, external scripts, remote CSS frameworks, or build tools in generated projects.
Always include index.html, styles.css, and script.js. Use relative paths. Put all custom styles in styles.css and all custom JavaScript in script.js.
The site must work by opening index.html in a browser. Make all visible buttons and navigation links behave meaningfully. Use semantic accessible HTML, mobile-first responsive CSS, strong visual hierarchy and realistic content.
Do not add API keys, secrets, analytics, trackers, or calls to external services. Never create unsafe file paths. Keep project files concise and complete.
When editing, preserve existing design and features unless the user's instruction asks to change them. Return the complete updated file set, not patches.`;

function safePath(path: string) {
  return !path.startsWith("/") &&
    !path.includes("\\") &&
    !path.split("/").some(part => part === ".." || part === "." || part === "") &&
    /^[a-zA-Z0-9._/-]+$/.test(path);
}

export async function POST(req: NextRequest) {
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a prompt between 4 and 5,000 characters." }, { status: 400 });
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        error: "Gemini is not connected. Add GEMINI_API_KEY to .env.local (local) or Vercel Environment Variables (deployment), then restart/redeploy."
      }, { status: 503 });
    }

    const { prompt, files } = parsed.data;
    const userPrompt = files?.length
      ? `Update this existing website project according to the request. Return every file needed for the complete updated project.\n\nREQUEST:\n${prompt}\n\nEXISTING PROJECT FILES:\n${files.map(f => `--- ${f.path} ---\n${f.content}`).join("\n\n")}`
      : `Create a complete website project for this brief:\n${prompt}`;

    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.65,
          maxOutputTokens: 16000,
          responseMimeType: "application/json",
          responseSchema
        }
      }),
      signal: AbortSignal.timeout(110000)
    });

    if (!upstream.ok) {
      const detail = await upstream.text();
      return NextResponse.json({ error: `Gemini API error (${upstream.status}): ${detail.slice(0, 450)}` }, { status: 502 });
    }
    const payload = await upstream.json();
    const text = payload.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("").trim();
    if (!text) {
      const reason = payload.candidates?.[0]?.finishReason || "unknown";
      return NextResponse.json({ error: `Gemini returned no project files (finish reason: ${reason}). Try a shorter brief.` }, { status: 502 });
    }

    let result: unknown;
    try { result = JSON.parse(text); }
    catch { return NextResponse.json({ error: "Gemini returned malformed project JSON. Please retry." }, { status: 502 }); }

    const ProjectSchema = z.object({
      projectName: z.string().min(1).max(100),
      summary: z.string().max(500),
      files: z.array(FileSchema).min(1).max(20)
    });
    const project = ProjectSchema.safeParse(result);
    if (!project.success) return NextResponse.json({ error: "The generated project did not match the expected file format. Please retry." }, { status: 502 });

    const seen = new Set<string>();
    for (const file of project.data.files) {
      if (!safePath(file.path) || seen.has(file.path)) {
        return NextResponse.json({ error: "The generated project contained an invalid or duplicate file path. Please retry." }, { status: 502 });
      }
      seen.add(file.path);
    }
    if (!seen.has("index.html")) return NextResponse.json({ error: "The generated project is missing index.html. Please retry." }, { status: 502 });

    return NextResponse.json(project.data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}