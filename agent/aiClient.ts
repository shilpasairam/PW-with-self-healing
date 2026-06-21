/**
 * Unified AI client – supports OpenAI (default) and Google Gemini.
 * Reads AI_PROVIDER, OPENAI_API_KEY / GEMINI_API_KEY from environment.
 */
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';

let _openai: OpenAI | null = null;
let _gemini: GoogleGenerativeAI | null = null;

/**
 * Send a prompt to the configured AI provider and return the text response.
 */
export async function complete(systemPrompt: string, userContent: string): Promise<string> {
  const provider = (process.env.AI_PROVIDER || 'openai').toLowerCase();

  if (provider === 'gemini') {
    if (!_gemini) {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) throw new Error('GEMINI_API_KEY is not set in .env');
      _gemini = new GoogleGenerativeAI(apiKey);
    }
    const model = _gemini.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
      systemInstruction: systemPrompt,
    });
    const result = await model.generateContent(userContent);
    return result.response.text().trim();
  }

  // Default: OpenAI
  if (!_openai) {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) throw new Error('OPENAI_API_KEY is not set in .env');
    _openai = new OpenAI({ apiKey });
  }
  const response = await _openai.chat.completions.create({
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
    temperature: 0.2,
  });
  return response.choices[0]?.message?.content?.trim() ?? '';
}

/** Strip ```typescript / ```ts / ``` fences from AI output */
export function stripCodeFences(text: string): string {
  return text
    .replace(/^```(?:typescript|ts|javascript|js|json|gherkin)?\n?/im, '')
    .replace(/\n?```$/im, '')
    .trim();
}
