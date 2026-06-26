import { streamText, StreamData, type CoreMessage } from "ai";
import { getChatModel } from "@/lib/llm";
import { buildSystemPrompt } from "@/lib/rag/prompt";
import { formatContext, retrieve } from "@/lib/rag/retrieve";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  let messages: CoreMessage[];
  try {
    ({ messages } = await req.json());
  } catch {
    return new Response("Invalid request body", { status: 400 });
  }

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const query =
    typeof lastUser?.content === "string"
      ? lastUser.content
      : Array.isArray(lastUser?.content)
        ? lastUser.content
            .map((p) => ("text" in p ? p.text : ""))
            .join(" ")
        : "";

  let context = "";
  let sources: ReturnType<typeof formatContext>["sources"] = [];
  try {
    const chunks = await retrieve(query);
    ({ context, sources } = formatContext(chunks));
  } catch (err) {
    console.error("[chat] retrieval failed:", err);
  }

  let model;
  try {
    model = getChatModel();
  } catch (err) {
    const message = err instanceof Error ? err.message : "LLM not configured";
    return new Response(message, { status: 500 });
  }

  const data = new StreamData();
  data.appendMessageAnnotation({ type: "sources", sources });

  let dataClosed = false;
  const closeData = () => {
    if (!dataClosed) {
      dataClosed = true;
      data.close();
    }
  };

  const result = streamText({
    model,
    system: buildSystemPrompt(context),
    messages,
    temperature: 0.3,
    onFinish: closeData,
    onError(event) {
      console.error("[chat] generation error:", event.error);
      closeData();
    },
  });

  return result.toDataStreamResponse({
    data,
    getErrorMessage(error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/x-api-key|api key|authentication|401/i.test(message)) {
        return "Claude rejected the API key. Check ANTHROPIC_API_KEY in your .env (it must be a valid, active key).";
      }
      return message || "Generation failed.";
    },
  });
}
