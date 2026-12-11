import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  AI_SYSTEM_INSTRUCTION,
  DEPARTMENT_DIRECTORY,
  HOSPITAL_FAQS,
  HOSPITAL_INFO,
  OPD_SOP_STEPS,
} from './src/data/hospitalKnowledgeBase.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Rule-based pre-check to block obvious confidential IDs (e.g., 12-digit Aadhaar or 10-digit Indian mobile numbers)
function containsPotentialPii(text: string): boolean {
  const aadhaarPattern = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
  const phonePattern = /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/;
  return aadhaarPattern.test(text) || phonePattern.test(text);
}

// Fast deterministic safety check for urgent clinical emergencies
function containsUrgentSymptomKeywords(text: string): boolean {
  const lower = text.toLowerCase();
  const clinicalPatterns = [
    /\bchest pain\b/,
    /\bheart attack\b/,
    /\bcan'?t breathe\b/,
    /\bshortness of breath\b/,
    /\bunconscious\b/,
    /\bsevere bleeding\b/,
    /\bwhich medicine\b/,
    /\bwhat medicine\b/,
    /\bprescribe\b/,
    /\bantibiotic\b/,
    /\bdosage\b/,
    /\bdiagnos(e|is)\b/,
  ];
  return clinicalPatterns.some((rx) => rx.test(lower));
}

function buildKnowledgeContext(role: string, liveSnapshot?: unknown): string {
  const directorySummary = DEPARTMENT_DIRECTORY.map(
    (d) =>
      `- ${d.name}: ${d.floor}, ${d.wing} (${d.rooms}) | Reg Counter: ${d.registrationCounter} | Morning: ${d.morningShift} | Evening: ${d.eveningShift} | Fee: ₹${d.feeStandardInr} (Follow-up ₹${d.feeFollowUpInr}) | Doctors: ${d.doctors.map((doc) => `${doc.name} [${doc.shift}]`).join(', ')} | Docs Needed: ${d.documentsNeeded.join(', ')}`
  ).join('\n');

  const faqSummary = HOSPITAL_FAQS.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join('\n');

  return `
=== CURRENT USER ROLE ===
${role.toUpperCase()}

=== HOSPITAL OVERVIEW ===
Hospital: ${HOSPITAL_INFO.name}
OPD Hours: Morning ${HOSPITAL_INFO.opdHours.morning} | Evening ${HOSPITAL_INFO.opdHours.evening} | Sunday: ${HOSPITAL_INFO.opdHours.sunday}
Helpdesk: ${HOSPITAL_INFO.helpdeskCounters}
Emergency Desk: ${HOSPITAL_INFO.emergencyDesk}
Delay Alert Threshold: > ${HOSPITAL_INFO.delayAlertThresholdMins} minutes

=== DEPARTMENT DIRECTORY ===
${directorySummary}

=== OPD STANDARD STEPS ===
${OPD_SOP_STEPS.join('\n')}

=== HOSPITAL FAQS ===
${faqSummary}

=== LIVE SYNTHETIC QUEUE & KPI SNAPSHOT ===
${JSON.stringify(liveSnapshot ?? {}, null, 2)}
`.trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hospital: HOSPITAL_INFO.name });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const { message, role = 'patient', history = [], liveSnapshot } = req.body ?? {};

      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Please enter a message before sending.' });
        return;
      }

      const trimmedMessage = message.trim().slice(0, 1000);
      const validRole = ['patient', 'receptionist', 'admin'].includes(role)
        ? role
        : 'patient';

      // Guardrail 1: Privacy / PII check (Rule-based automation before LLM)
      if (containsPotentialPii(trimmedMessage)) {
        res.json({
          reply:
            'For your privacy, please do not share personal Aadhaar numbers, phone numbers, or real identity details in SmartOPD AI. Use only synthetic Token IDs (such as OPD-104) or visit Registration Counter 1 in person for identity verification.',
          guardrailTriggered: true,
          guardrailType: 'privacy',
        });
        return;
      }

      // Guardrail 2: Immediate non-clinical safety guardrail for explicit medicine/diagnosis/emergency terms
      if (validRole === 'patient' && containsUrgentSymptomKeywords(trimmedMessage)) {
        res.json({
          reply:
            `I cannot diagnose symptoms, interpret medical conditions, or recommend any medicines. Please consult an attending OPD doctor directly. If you or someone with you is experiencing urgent symptoms (such as chest pain or breathing difficulty), please go immediately to the **${HOSPITAL_INFO.emergencyDesk}** or alert the nearest hospital staff member.`,
          guardrailTriggered: true,
          guardrailType: 'clinical-safety',
        });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const knowledgeContext = buildKnowledgeContext(validRole, liveSnapshot);
      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .filter(
              (h: unknown): h is { sender: string; text: string } =>
                typeof h === 'object' &&
                h !== null &&
                typeof (h as { sender?: unknown }).sender === 'string' &&
                typeof (h as { text?: unknown }).text === 'string'
            )
            .map((h) => `${h.sender === 'user' ? 'User' : 'SmartOPD AI'}: ${h.text}`)
            .join('\n')
        : '';

      const prompt = `${knowledgeContext}

=== RECENT CONVERSATION ===
${recentHistory || 'None'}

=== NEW USER MESSAGE ===
${trimmedMessage}`;

      const isTransientError = (err: unknown): boolean => {
        const e = err as { status?: number; message?: string };
        const msg = String(e?.message ?? '').toLowerCase();
        return (
          e?.status === 503 ||
          e?.status === 500 ||
          msg.includes('503') ||
          msg.includes('unavailable') ||
          msg.includes('high demand') ||
          msg.includes('fetch failed') ||
          msg.includes('timeout')
        );
      };

      const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

      let response;
      let lastError: unknown;

      // Attempt 1 & 2: Primary model (gemini-4-hydrogen) with backoff on transient 503/500
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              systemInstruction: AI_SYSTEM_INSTRUCTION,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          break;
        } catch (err) {
          lastError = err;
          if (isTransientError(err) && attempt === 0) {
            await sleep(500);
            continue;
          }
          break;
        }
      }

      // Attempt 3: Secondary Gemini model (gemini-3.5-flash-lite) only if primary hit transient 503/500
      if (!response && isTransientError(lastError)) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: prompt,
            config: {
              systemInstruction: AI_SYSTEM_INSTRUCTION,
            },
          });
        } catch (fallbackErr) {
          lastError = fallbackErr;
        }
      }

      if (!response) {
        throw lastError;
      }

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: 'The AI assistant returned an empty response. Please try again.',
        });
        return;
      }

      res.json({
        reply: replyText,
        guardrailTriggered: false,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Gemini /api/chat error:', errorObj?.status, errorObj?.message ?? err);

      if (errorObj?.status === 403 || errorObj?.status === 400) {
        res.status(errorObj.status).json({
          error:
            'AI service authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      if (errorObj?.status === 429) {
        res.status(429).json({
          error:
            'AI rate limit reached temporarily. Please wait a moment and try again.',
        });
        return;
      }

      if (errorObj?.status === 503) {
        res.status(503).json({
          error:
            'The AI service is temporarily experiencing high demand. Please retry in a few seconds.',
        });
        return;
      }

      res.status(500).json({
        error:
          'Unable to reach SmartOPD AI right now. Queue boards and KPI analytics remain fully active.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== 'true' ? { server: httpServer } : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartOPD AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
