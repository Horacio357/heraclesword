import type { OracleMessage } from '../types/scene';

interface AskOracleParams {
  question: string;
  history: OracleMessage[];
  systemPrompt?: string;
  clientApiKey?: string;
}

export interface OracleReply {
  answer: string;
  source: 'gemini' | 'local';
}

const DEFAULT_SYSTEM_PROMPT =
  'Eres la Pirámide Suprema de los Tres Anillos, el Oráculo del Sector C en Zektor 3-5-7/9. Hablas en español con tono sereno, cordial, sabio y levemente simbólico-arquitectónico (escuadra, compás, proporción, claridad). Ofreces consejos concretos, profundos y útiles en 3 a 5 oraciones claras, sin divagar ni ser genérico.';

function buildLocalOracleAdvice(question: string): string {
  const q = question.toLowerCase();

  if (/(trabajo|proyecto|negocio|carrera|dinero|emprend|codigo|program|web|estudio)/.test(q)) {
    return 'Toda obra duradera se traza primero con la escuadra de la claridad antes de levantar un solo bloque. Dividí tu objetivo en una primera piedra pequeña que puedas completar hoy mismo y dejá que el resultado real guíe el siguiente plano. La constancia silenciosa supera siempre al impulso desordenado: medí, ejecutá y pulí sin buscar la perfección antes del movimiento.';
  }

  if (/(duda|decid|elegir|camino|opcion|cambio|futuro|rumbo)/.test(q)) {
    return 'Cuando dos puertas parecen iguales desde lejos, no es falta de certeza: es falta de perspectiva. Preguntate cuál de los dos caminos te obligaría a crecer en seis meses y cuál solo protege tu comodidad actual. El compás traza un círculo perfecto solo cuando un pie permanece firme en tus valores mientras el otro se atreve a girar.';
  }

  if (/(miedo|ansied|estres|bloque|cansad|dificil|fracas|error|perd)/.test(q)) {
    return 'La resistencia que sentís no es una muralla definitiva, sino el peso natural de estar saliendo de una zona pequeña. Reducí el horizonte a las próximas veinticuatro horas: respirá, ordená una sola prioridad y soltá lo que no depende de tus manos. Incluso las columnas más firmes descansan sobre pausas bien medidas.';
  }

  if (/(amor|pareja|relacion|amigo|familia|persona|querer|vincul)/.test(q)) {
    return 'En todo vínculo verdadero la armonía nace de la proporción: escuchar con la misma atención con la que deseás ser comprendido. Hablá con franqueza serena sobre lo que sentís, sin exigir que el otro adivine tus planos internos. Lo que se construye sobre honestidad simple resiste cualquier tormenta.';
  }

  if (/(crear|arte|idea|creativ|inspir|diseñ|music|escrib)/.test(q)) {
    return 'La inspiración rara vez desciende sobre un lienzo inmóvil; suele aparecer en medio de la obra imperfecta. Mezclá dos referencias que nadie haya unido todavía y permitite una primera versión cruda sin juzgarla demasiado pronto. Al mirar desde arriba, como sobre el Void, descubrirás el patrón que ya estaba ahí.';
  }

  return 'La respuesta que buscás ya tiene sus cimientos en la pregunta que te atreviste a formular. Observá tu situación con la calma de quien contempla la geometría completa: separá lo esencial del ruido urgente y elegí el paso más honesto que puedas dar hoy. La claridad no llega antes de caminar, sino mientras atravesás el umbral.';
}

export async function askPyramidOracle({
  question,
  history,
  systemPrompt,
  clientApiKey,
}: AskOracleParams): Promise<OracleReply> {
  const trimmed = question.trim();
  const promptText = systemPrompt?.trim() || DEFAULT_SYSTEM_PROMPT;

  // 1. Try secure Netlify serverless endpoint (/api/oracle)
  try {
    const resp = await fetch('/api/oracle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: trimmed,
        history: history.map((m) => ({ role: m.role, text: m.text })),
        systemPrompt: promptText,
      }),
    });
    if (resp.ok) {
      const contentType = resp.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await resp.json()) as { answer?: string; fallback?: boolean };
        if (data.answer && !data.fallback) {
          return { answer: data.answer, source: 'gemini' };
        }
      }
    }
  } catch {
    /* local dev without Netlify CLI — continue cleanly to optional client key or local fallback */
  }

  // 2. Optional Admin-configured Gemini API key for local dev / direct browser testing
  const directKey = clientApiKey?.trim();
  if (directKey) {
    try {
      const contents = [
        ...history.slice(-6).map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        })),
        { role: 'user', parts: [{ text: trimmed }] },
      ];

      const geminiResp = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': directKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: promptText }],
            },
            contents,
            generationConfig: {
              temperature: 0.85,
              maxOutputTokens: 420,
            },
          }),
        }
      );

      if (geminiResp.ok) {
        const data = (await geminiResp.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const answer = data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? '')
          .join('')
          .trim();
        if (answer) {
          return { answer, source: 'gemini' };
        }
      }
    } catch {
      /* fallback cleanly */
    }
  }

  // 3. Built-in reflective symbolic Oracle fallback (always works offline / without key)
  await new Promise((r) => window.setTimeout(r, 520));
  return {
    answer: buildLocalOracleAdvice(trimmed),
    source: 'local',
  };
}
