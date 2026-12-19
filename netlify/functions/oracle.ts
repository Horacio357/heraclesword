interface OracleRequestBody {
  question?: string;
  history?: { role: 'user' | 'oracle'; text: string }[];
  systemPrompt?: string;
}

const DEFAULT_SYSTEM_PROMPT =
  'Eres la Pirámide Suprema de los Tres Anillos, el Oráculo del Sector C en Zektor 3-5-7/9. Hablas en español con tono cordial, sereno, sabio y levemente simbólico-arquitectónico (escuadra, compás, proporción, claridad). Ofreces consejos concretos, profundos y útiles en 3 a 5 oraciones claras, sin divagar ni ser genérico.';

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return Response.json({ fallback: true, reason: 'GEMINI_API_KEY not configured' }, { status: 200 });
  }

  try {
    const body = (await req.json()) as OracleRequestBody;
    const question = body.question?.trim();
    if (!question) {
      return Response.json({ error: 'Question is required' }, { status: 400 });
    }

    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const contents = [
      ...history.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      })),
      { role: 'user', parts: [{ text: question }] },
    ];

    const systemText = (body.systemPrompt && body.systemPrompt.trim()) || DEFAULT_SYSTEM_PROMPT;

    const geminiResp = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemText }],
          },
          contents,
          generationConfig: {
            temperature: 0.85,
            maxOutputTokens: 420,
          },
        }),
      }
    );

    if (!geminiResp.ok) {
      return Response.json(
        { fallback: true, reason: `Gemini HTTP ${geminiResp.status}` },
        { status: 200 }
      );
    }

    const data = (await geminiResp.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const answer = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();

    if (!answer) {
      return Response.json({ fallback: true, reason: 'Empty model response' }, { status: 200 });
    }

    return Response.json({ answer, source: 'gemini' }, { status: 200 });
  } catch {
    return Response.json({ fallback: true, reason: 'Unexpected error' }, { status: 200 });
  }
}
