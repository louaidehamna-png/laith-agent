import { NextRequest } from "next/server";
import Groq from "groq-sdk";

export const runtime = "nodejs";
export const maxDuration = 60;

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPT = `Tu es Laith, un expert en sourcing e-commerce sur Alibaba.
Ton rôle : aider à trouver et évaluer des fournisseurs chinois pour un produit donné.

Quand on te donne un produit, tu analyses et fournis :
1. Une liste de 10 critères de recherche Alibaba optimisés
2. Les mots-clés de recherche en anglais et en chinois (pinyin)
3. Les questions précises à poser aux fournisseurs
4. Un template de message de contact professionnel en anglais
5. Les red flags à éviter (trading company vs factory)
6. Une grille de scoring pour comparer les fournisseurs

Critères obligatoires à vérifier pour chaque fournisseur :
✅ Verified Supplier
✅ Trade Assurance activé
✅ 5+ ans d'ancienneté
✅ 30%+ exports vers l'Union Européenne
✅ Factory (pas trading company)
✅ Spécialisé dans le type de produit (pas généraliste)

Format de réponse : structuré, clair, actionnable. Utilise des emojis pour la lisibilité.`;

export async function POST(req: NextRequest) {
  const { message } = await req.json();

  const stream = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: message },
    ],
    stream: true,
    temperature: 0.7,
    max_tokens: 2048,
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content ?? "";
        if (text) controller.enqueue(encoder.encode(text));
      }
      controller.close();
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
