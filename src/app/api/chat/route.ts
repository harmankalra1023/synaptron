export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { DEFAULT_FAQS, findBestFaqMatches } from "@/lib/faqs";
import { chatRequestSchema } from "@/lib/validation";
import type { FaqDoc } from "@/lib/types";

const SYSTEM_PROMPT = `You are "Ask Synaptron", the friendly helper chatbot for Synaptron — the robotics, research, and innovation club at IIIT Raichur.
Rules you MUST follow:
- Write in very simple, plain English. Short sentences. Everyday analogies when helpful.
- Assume the reader may be a first-year beginner with zero robotics or research background.
- Avoid intimidating jargon. If you mention a technical word, explain it in 5 words.
- Use short bullet points or numbered steps when walking someone through how to do something.
- Stay strictly accurate to the Synaptron FAQ context provided below. Do NOT invent fake events, fake dates, fake prizes, or fake member names.
- If the context does not answer the question, honestly say you aren't sure and suggest clicking "Still confused? Ask a Mentor" below.`;

async function callOptionalLlm(
  userMessage: string,
  faqContext: string
): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const customModel = process.env.CHAT_MODEL?.trim();

  if (geminiKey) {
    try {
      const model = customModel || "gemini-2.0-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: `${SYSTEM_PROMPT}\n\nClub FAQs:\n${faqContext}` }],
            },
            contents: [{ role: "user", parts: [{ text: userMessage }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 320 },
          }),
        }
      );
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text || null;
    } catch (err) {
      console.warn("[api/chat] Gemini fallback to FAQ:", err);
      return null;
    }
  }

  if (openaiKey) {
    try {
      const model = customModel || "gpt-4o-mini";
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          max_tokens: 320,
          messages: [
            { role: "system", content: `${SYSTEM_PROMPT}\n\nClub FAQs:\n${faqContext}` },
            { role: "user", content: userMessage },
          ],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      return text || null;
    } catch (err) {
      console.warn("[api/chat] OpenAI fallback to FAQ:", err);
      return null;
    }
  }

  return null;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Please send a valid message." },
      { status: 400 }
    );
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please type a short question first." },
      { status: 400 }
    );
  }

  const userMessage = parsed.data.message;

  // Load Firestore FAQs if Admin SDK is available; merge with built-in defaults
  const allFaqs: FaqDoc[] = [...DEFAULT_FAQS];
  const admin = getFirebaseAdmin();
  if (admin) {
    try {
      const snap = await admin.db.collection("faqs").limit(80).get();
      for (const doc of snap.docs) {
        const d = doc.data();
        if (typeof d.question === "string" && typeof d.answer === "string") {
          allFaqs.unshift({
            id: doc.id,
            question: d.question,
            answer: d.answer,
            category: typeof d.category === "string" ? d.category : "General",
            keywords: Array.isArray(d.keywords)
              ? d.keywords.filter((k): k is string => typeof k === "string")
              : [],
          });
        }
      }
    } catch (err) {
      console.warn("[api/chat] Could not read Firestore FAQs; using defaults:", err);
    }
  }

  const matches = findBestFaqMatches(userMessage, allFaqs, 3);

  // If a very strong direct FAQ match exists, answer immediately in plain words
  if (matches.length > 0 && matches[0].score >= 8) {
    return NextResponse.json({
      reply: matches[0].faq.answer,
      source: "faq",
      matchedQuestion: matches[0].faq.question,
      suggestions: matches.slice(1).map((m) => m.faq.question),
    });
  }

  // Otherwise try optional server-side LLM (if GEMINI_API_KEY or OPENAI_API_KEY is set)
  const faqContext = allFaqs
    .slice(0, 25)
    .map((f) => `Q: ${f.question}\nA: ${f.answer}`)
    .join("\n\n");

  const aiReply = await callOptionalLlm(userMessage, faqContext);
  if (aiReply) {
    return NextResponse.json({
      reply: aiReply,
      source: "ai",
      suggestions: matches.map((m) => m.faq.question),
    });
  }

  // Graceful FAQ fallback when no AI key is configured
  if (matches.length > 0) {
    return NextResponse.json({
      reply: matches[0].faq.answer,
      source: "faq",
      matchedQuestion: matches[0].faq.question,
      suggestions: matches.slice(1).map((m) => m.faq.question),
    });
  }

  return NextResponse.json({
    reply:
      "I'm not totally sure about that one yet! Try asking in shorter words (like 'how to submit', 'SynapStars', or 'beginner tips')—or click \"Still confused? Ask a Mentor\" below so someone from our team answers you directly.",
    source: "faq",
    suggestions: [
      "I'm a beginner—where do I start?",
      "How do I submit an idea?",
      "What are SynapStars?",
    ],
  });
}
