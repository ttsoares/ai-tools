import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";

export async function POST(req: Request) {
  try {
    const { prompt } = await req.json();

    if (typeof prompt !== "string" || !prompt.trim()) {
      return Response.json({ error: "Invalid prompt." }, { status: 400 });
    }

    const { text } = await generateText({
      model: openai("gpt-4.1-nano"),
      prompt: prompt,
      maxOutputTokens: 200,
    });

    return Response.json({ text });
  } catch (error) {
    console.error("Error:", error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
