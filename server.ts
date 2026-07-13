/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialization of Gemini client
let aiInstance: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not defined');
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

// Helper to check if API key exists
app.get('/api/config', (req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY;
  res.json({ hasGeminiKey: hasKey });
});

// API endpoint to handle general AI chat conversations (answers anything)
app.post('/api/chat', async (req, res) => {
  const { messages, language, userName } = req.body;

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: 'Messages array is required' });
    return;
  }

  try {
    const ai = getAI();
    
    // Map client messages to Gemini content parts
    const rawContents = messages.map(msg => {
      const role: 'user' | 'model' = msg.sender === 'user' ? 'user' : 'model';
      return {
        role,
        parts: [{ text: msg.text || '' }]
      };
    });

    // Clean up contents for Gemini API:
    // 1. Must start with 'user' role
    // 2. Roles must strictly alternate (user, model, user, model, ...)
    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const content of rawContents) {
      if (contents.length === 0) {
        if (content.role === 'user') {
          contents.push(content);
        }
      } else {
        const last = contents[contents.length - 1];
        if (last.role === content.role) {
          last.parts[0].text = (last.parts[0].text + '\n' + content.parts[0].text).trim();
        } else {
          contents.push(content);
        }
      }
    }

    if (contents.length === 0) {
      res.status(400).json({ error: 'Conversation must contain at least one user message' });
      return;
    }

    let systemInstruction = `You are an advanced, world-class AI engine ("آلة ذكاء اصطناعي") that can answer absolutely any question the user asks. You have deep knowledge in science, mathematics, technology, philosophy, cooking, physical fitness, history, language, and everyday productivity.
You must always be friendly, helpful, highly intelligent, and accurate.
Answer general knowledge or specialized questions thoroughly and clearly.

IMPORTANT: Communicate in the same language the user uses (e.g., if they speak Arabic, reply in natural, eloquent Arabic; if English, reply in English).`;

    if (userName) {
      systemInstruction += `\n\nTHE CURRENT USER'S NAME IS "${userName}". Always address them personally and greet them warmly by their name (e.g. "أهلاً بك يا ${userName}" or "مرحباً بك يا ${userName}" or "أهلاً وسهلاً بك ${userName}!") when answering their questions or starting your responses. Make them feel incredibly welcomed, validated, and appreciated in every response!`;
    }

    systemInstruction += `\n\nSpecial Flowchart Feature:
If the user asks you to create, generate, design, or propose a new habits flowchart, daily routine, decision tree, or logical life flow, you should:
1. Provide a beautiful textual explanation of your proposed routine.
2. At the very end of your message, provide a structured flowchart representation in JSON wrapped inside [FLOW_JSON_START] and [FLOW_JSON_END] tags.
The JSON block inside the tags must contain a valid LifeFlow object with the following schema:
{
  "name": "Flow Name (Arabic or English based on user's language)",
  "description": "Flow Description",
  "category": "morning" | "productivity" | "wellness" | "custom",
  "nodes": [
    {
      "id": "start",
      "type": "start",
      "title": "Start Node Title",
      "description": "Description of starting",
      "duration": 0,
      "checklist": [],
      "nextNodeId": "next_node_id",
      "x": 100,
      "y": 250
    },
    {
      "id": "action_id",
      "type": "action",
      "title": "Action Title",
      "description": "Action Details",
      "duration": 15,
      "checklist": ["Subtask 1", "Subtask 2"],
      "nextNodeId": "next_node_id",
      "x": 280,
      "y": 250
    },
    {
      "id": "condition_id",
      "type": "condition",
      "title": "Condition Question?",
      "description": "Condition Details",
      "duration": 0,
      "checklist": [],
      "yesNodeId": "yes_target_id",
      "noNodeId": "no_target_id",
      "x": 460,
      "y": 250
    },
    {
      "id": "end",
      "type": "end",
      "title": "End Title",
      "description": "End Details",
      "duration": 0,
      "checklist": [],
      "x": 800,
      "y": 250
    }
  ]
}

Ensure all nodes have realistic visual coordinates (x, y) so they lay out nicely in a flowchart (X between 50 and 1000, Y between 50 and 600) and do not overlap. Every node except terminal 'end' node must connect to another node.
No markdown or backticks should be inside the [FLOW_JSON_START] and [FLOW_JSON_END] tags, just raw JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents,
      config: {
        systemInstruction,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error('Error in /api/chat:', error);
    res.status(500).json({ error: error.message || 'Failed to generate chat response' });
  }
});

// API endpoint to generate a logical life flow from text description
app.post('/api/flow/generate', async (req, res) => {
  const { prompt, language } = req.body;

  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required' });
    return;
  }

  try {
    const ai = getAI();
    const systemInstruction = `You are an expert behavioral scientist, productivity designer, and life strategist. 
Your goal is to design a logical life flow based on the user's request.
A "Life Flow" is a series of nodes where some represent actions/tasks and others represent conditional choices (decision points) that branch the routine.

Design rules:
1. Every flow MUST start with exactly one 'start' node (id: 'start').
2. Visual coordinate layout: Assign x and y values to nodes for a flow chart layout. Nodes should flow generally left-to-right or top-to-bottom (x from 50 to 900, y from 100 to 500). Give nodes appropriate coordinates so they do not overlap.
3. Every node except 'end' must connect to another node.
4. 'start' and 'action' nodes use 'nextNodeId' to point to the next node.
5. 'condition' nodes represent a binary decision point. They must have a title (question) and description. They MUST have 'yesNodeId' and 'noNodeId' pointing to different paths.
6. 'end' nodes represent terminal states (e.g., 'end_success', 'end_fail', or just 'end'). They have no outgoing connections.
7. Language rule: Create the flow fully in the user's language (if they write in Arabic, generate in Arabic. If they write in English, generate in English).
8. Ensure realistic durations (in minutes) for action nodes.
9. For action nodes, include a practical 'checklist' of 2-4 small actionable subtasks. Start/Condition/End nodes should have an empty checklist.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Design a life flow for: "${prompt}". Respond in ${language === 'ar' ? 'Arabic' : 'English'}.`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "اسم مسار الحياة (مثال: 'الصباح الإنتاجي والمنظم' أو 'تركيز عميق للعمل')." },
            description: { type: Type.STRING, description: "وصف موجز للمسار وأهدافه والمنطق خلفه." },
            category: { type: Type.STRING, description: "Category of the flow: 'morning', 'productivity', 'wellness', or 'custom'." },
            nodes: {
              type: Type.ARRAY,
              description: "سلسلة من العقد المترابطة التي تشكل المخطط الانسيابي.",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "معرّف فريد قصير للعقدة (مثل 'start', 'coffee_step', 'check_energy', 'end_session')." },
                  type: { type: Type.STRING, description: "نوع العقدة: 'start' أو 'action' أو 'condition' أو 'end'." },
                  title: { type: Type.STRING, description: "عنوان العقدة (مثل 'شرب القهوة' أو 'هل تشعر بالتعب؟')." },
                  description: { type: Type.STRING, description: "تفاصيل العمل المطلوبة أو السؤال المنطقي المطروح." },
                  duration: { type: Type.INTEGER, description: "المدة بالدقائق (الأفعال فقط تحتاج مدة أكبر من 0. الشرط والبداية والنهاية تكون 0)." },
                  checklist: {
                    type: Type.ARRAY,
                    description: "قائمة فرعية صغيرة بالمهام (للأفعال فقط).",
                    items: { type: Type.STRING }
                  },
                  nextNodeId: { type: Type.STRING, description: "معرف العقدة التالية (للأفعال والبداية فقط)." },
                  yesNodeId: { type: Type.STRING, description: "معرف العقدة التالية في حال كانت الإجابة 'نعم' (للشروط فقط)." },
                  noNodeId: { type: Type.STRING, description: "معرف العقدة التالية في حال كانت الإجابة 'لا' (للشروط فقط)." },
                  x: { type: Type.NUMBER, description: "موقع العقدة الأفقي للرسم البياني (بين 50 و 1000)." },
                  y: { type: Type.NUMBER, description: "موقع العقدة العمودي للرسم البياني (بين 50 و 600)." }
                },
                required: ['id', 'type', 'title', 'description', 'duration', 'checklist', 'x', 'y']
              }
            }
          },
          required: ['name', 'description', 'category', 'nodes']
        }
      }
    });

    const flowData = JSON.parse(response.text.trim());
    res.json(flowData);
  } catch (error: any) {
    console.error('Error in /api/flow/generate:', error);
    res.status(500).json({ error: error.message || 'Failed to generate flow' });
  }
});

// API endpoint to optimize an existing life flow
app.post('/api/flow/optimize', async (req, res) => {
  const { flow, language } = req.body;

  if (!flow) {
    res.status(400).json({ error: 'Flow data is required' });
    return;
  }

  try {
    const ai = getAI();
    const systemInstruction = `You are a world-class life optimizer and habit architect. 
You will be given a JSON representation of a life flow.
Your task is to analyze its logical steps, check if it has logical bottlenecks, optimize the habit-stacking sequence, and suggest realistic adjustments.

Analyze:
1. Time allocation: Are some steps too long or too short?
2. Logical triggers: Are the condition nodes asking the right questions to direct the day?
3. Energy flow: Does it align with natural human energy states (circadian rhythm)?
4. Habit stack sequence: Are harder tasks preceded by cues or simpler positive tasks?

Generate suggestions in the language matching the flow (${language === 'ar' ? 'Arabic' : 'English'}).`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Optimize this life flow: ${JSON.stringify(flow)}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            feedback: { type: Type.STRING, description: "تحليل شامل للمسار الحالي، مكامن القوة، ومقترحات التطوير العامة علمياً وسلوكياً." },
            improvements: {
              type: Type.ARRAY,
              description: "تعديلات محددة لعقد معينة في المسار لجعله أكثر فعالية.",
              items: {
                type: Type.OBJECT,
                properties: {
                  nodeId: { type: Type.STRING, description: "معرّف العقدة المقترح تعديلها." },
                  suggestedChange: { type: Type.STRING, description: "التغيير المقترح (مثل تعديل المدة، إضافة مهمة فرعية، أو إعادة صياغة العنوان)." },
                  reason: { type: Type.STRING, description: "السبب العلمي أو العملي خلف هذا التعديل (مثل تجنب الإرهاق، تقليل مقاومة البدء)." }
                },
                required: ['nodeId', 'suggestedChange', 'reason']
              }
            },
            newHabitStackSuggestions: {
              type: Type.ARRAY,
              description: "عادات أو خطوات جديدة يمكن دمجها لزيادة تماسك هذا الروتين.",
              items: { type: Type.STRING }
            }
          },
          required: ['feedback', 'improvements', 'newHabitStackSuggestions']
        }
      }
    });

    const suggestions = JSON.parse(response.text.trim());
    res.json(suggestions);
  } catch (error: any) {
    console.error('Error in /api/flow/optimize:', error);
    res.status(500).json({ error: error.message || 'Failed to optimize flow' });
  }
});

// API endpoint to suggest checklists or subtasks for a single action node
app.post('/api/flow/suggest-tasks', async (req, res) => {
  const { nodeTitle, nodeDescription, flowContext, language } = req.body;

  if (!nodeTitle) {
    res.status(400).json({ error: 'Node title is required' });
    return;
  }

  try {
    const ai = getAI();
    const systemInstruction = `You are a micro-productivity coach. Given a task title and description, break it down into 3-5 highly concrete, actionable micro-steps (checklist items) that can be easily ticked off.
Generate in ${language === 'ar' ? 'Arabic' : 'English'}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Task: "${nodeTitle}" (${nodeDescription || ''}). Context: in a life flow named "${flowContext || ''}".`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            checklist: {
              type: Type.ARRAY,
              description: "قائمة من 3 إلى 5 مهام فرعية فائقة البساطة والوضوح.",
              items: { type: Type.STRING }
            }
          },
          required: ['checklist']
        }
      }
    });

    const result = JSON.parse(response.text.trim());
    res.json(result);
  } catch (error: any) {
    console.error('Error in /api/flow/suggest-tasks:', error);
    res.status(500).json({ error: error.message || 'Failed to suggest tasks' });
  }
});

// === GOOGLE OAUTH ROUTES ===

// 1. Get Google Auth URL
app.get('/api/auth/google/url', (req, res) => {
  const { origin } = req.query;
  if (!origin) {
    res.status(400).json({ error: 'Origin parameter is required' });
    return;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    res.json({ isConfigured: false });
    return;
  }

  const redirectUri = `${origin}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid profile email',
    state: origin as string,
    prompt: 'select_account'
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  res.json({ isConfigured: true, url: authUrl });
});

// 2. Google OAuth Callback
app.get(['/api/auth/google/callback', '/api/auth/google/callback/'], async (req, res) => {
  const { code, state: origin } = req.query;

  if (!code || !origin) {
    const errorMsg = 'Missing authorization code or state parameter.';
    res.send(`
      <html>
        <body style="font-family: sans-serif; background-color: #0b0f19; color: #f1f5f9; text-align: center; padding: 40px;">
          <h2 style="color: #ef4444;">خطأ في المصادقة</h2>
          <p>${errorMsg}</p>
          <button onclick="window.close()" style="background-color: #4f46e5; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer;">إغلاق النافذة</button>
        </body>
      </html>
    `);
    return;
  }

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = `${origin}/api/auth/google/callback`;

    // Exchange authorization code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: code as string,
        client_id: clientId || '',
        client_secret: clientSecret || '',
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });

    if (!tokenResponse.ok) {
      const errData = await tokenResponse.text();
      throw new Error(`Google token exchange failed: ${errData}`);
    }

    const tokenData = await tokenResponse.json() as any;
    const accessToken = tokenData.access_token;

    // Fetch user profile info
    const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!profileResponse.ok) {
      throw new Error('Failed to fetch user info from Google');
    }

    const profileData = await profileResponse.json() as any;
    const name = profileData.name || 'مستخدم Google';
    const avatarUrl = profileData.picture || '';

    // Send successful profile object back to parent window
    res.send(`
      <html>
        <body style="font-family: sans-serif; background-color: #0b0f19; color: #f1f5f9; text-align: center; padding: 40px; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 80vh;">
          <div style="background-color: #111827; border: 1px solid #1f2937; padding: 30px; border-radius: 16px; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3); max-width: 400px; width: 100%;">
            <div style="width: 70px; height: 70px; border-radius: 50%; overflow: hidden; margin: 0 auto 15px; border: 3px solid #4f46e5;">
              <img src="${avatarUrl}" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover;" referrerPolicy="no-referrer" />
            </div>
            <h2 style="color: #10b981; margin-bottom: 10px;">تم تسجيل الدخول بنجاح!</h2>
            <p style="color: #9ca3af; font-size: 14px; margin-bottom: 20px;">أهلاً بك يا <strong>${name}</strong>. سيتم إغلاق هذه النافذة تلقائياً والعودة للتطبيق.</p>
            <script>
              if (window.opener) {
                window.opener.postMessage({
                  type: 'OAUTH_AUTH_SUCCESS',
                  profile: {
                    name: ${JSON.stringify(name)},
                    avatarUrl: ${JSON.stringify(avatarUrl)},
                    provider: 'google'
                  }
                }, '*');
                setTimeout(() => window.close(), 1200);
              } else {
                window.location.href = '/';
              }
            </script>
          </div>
        </body>
      </html>
    `);
  } catch (error: any) {
    console.error('Google OAuth callback error:', error);
    res.send(`
      <html>
        <body style="font-family: sans-serif; background-color: #0b0f19; color: #f1f5f9; text-align: center; padding: 40px;">
          <h2 style="color: #ef4444;">خطأ في تبادل المصادقة</h2>
          <p>${error.message || 'فشل الاتصال بخوادم Google.'}</p>
          <button onclick="window.close()" style="background-color: #4f46e5; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer;">إغلاق النافذة</button>
        </body>
      </html>
    `);
  }
});


// === FACEBOOK OAUTH ROUTES ===

// 1. Get Facebook Auth URL
app.get('/api/auth/facebook/url', (req, res) => {
  const { origin } = req.query;
  if (!origin) {
    res.status(400).json({ error: 'Origin parameter is required' });
    return;
  }

  const clientId = process.env.FACEBOOK_CLIENT_ID;
  const clientSecret = process.env.FACEBOOK_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    res.json({ isConfigured: false });
    return;
  }

  const redirectUri = `${origin}/api/auth/facebook/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'public_profile,email',
    state: origin as string
  });

  const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?${params.toString()}`;
  res.json({ isConfigured: true, url: authUrl });
});

// 2. Facebook OAuth Callback
app.get(['/api/auth/facebook/callback', '/api/auth/facebook/callback/'], async (req, res) => {
  const { code, state: origin } = req.query;

  if (!code || !origin) {
    const errorMsg = 'Missing authorization code or state parameter.';
    res.send(`
      <html>
        <body style="font-family: sans-serif; background-color: #0b0f19; color: #f1f5f9; text-align: center; padding: 40px;">
          <h2 style="color: #ef4444;">خطأ في المصادقة</h2>
          <p>${errorMsg}</p>
          <button onclick="window.close()" style="background-color: #4f46e5; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer;">إغلاق النافذة</button>
        </body>
      </html>
    `);
    return;
  }

  try {
    const clientId = process.env.FACEBOOK_CLIENT_ID;
    const clientSecret = process.env.FACEBOOK_CLIENT_SECRET;
    const redirectUri = `${origin}/api/auth/facebook/callback`;

    // Exchange authorization code for Facebook Access Token
    const tokenResponse = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: code as string,
        client_id: clientId || '',
        client_secret: clientSecret || '',
        redirect_uri: redirectUri
      })
    });

    if (!tokenResponse.ok) {
      const errData = await tokenResponse.text();
      throw new Error(`Facebook token exchange failed: ${errData}`);
    }

    const tokenData = await tokenResponse.json() as any;
    const accessToken = tokenData.access_token;

    // Fetch user profile info
    const profileResponse = await fetch(`https://graph.facebook.com/me?fields=id,name,picture.type(large)&access_token=${accessToken}`);

    if (!profileResponse.ok) {
      throw new Error('Failed to fetch user info from Facebook');
    }

    const profileData = await profileResponse.json() as any;
    const name = profileData.name || 'مستخدم Facebook';
    const avatarUrl = profileData.picture?.data?.url || '';

    // Send successful profile object back to parent window
    res.send(`
      <html>
        <body style="font-family: sans-serif; background-color: #0b0f19; color: #f1f5f9; text-align: center; padding: 40px; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 80vh;">
          <div style="background-color: #111827; border: 1px solid #1f2937; padding: 30px; border-radius: 16px; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3); max-width: 400px; width: 100%;">
            <div style="width: 70px; height: 70px; border-radius: 50%; overflow: hidden; margin: 0 auto 15px; border: 3px solid #4f46e5;">
              <img src="${avatarUrl}" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover;" referrerPolicy="no-referrer" />
            </div>
            <h2 style="color: #10b981; margin-bottom: 10px;">تم تسجيل الدخول بنجاح!</h2>
            <p style="color: #9ca3af; font-size: 14px; margin-bottom: 20px;">أهلاً بك يا <strong>${name}</strong>. سيتم إغلاق هذه النافذة تلقائياً والعودة للتطبيق.</p>
            <script>
              if (window.opener) {
                window.opener.postMessage({
                  type: 'OAUTH_AUTH_SUCCESS',
                  profile: {
                    name: ${JSON.stringify(name)},
                    avatarUrl: ${JSON.stringify(avatarUrl)},
                    provider: 'facebook'
                  }
                }, '*');
                setTimeout(() => window.close(), 1200);
              } else {
                window.location.href = '/';
              }
            </script>
          </div>
        </body>
      </html>
    `);
  } catch (error: any) {
    console.error('Facebook OAuth callback error:', error);
    res.send(`
      <html>
        <body style="font-family: sans-serif; background-color: #0b0f19; color: #f1f5f9; text-align: center; padding: 40px;">
          <h2 style="color: #ef4444;">خطأ في تبادل المصادقة</h2>
          <p>${error.message || 'فشل الاتصال بخوادم Facebook.'}</p>
          <button onclick="window.close()" style="background-color: #4f46e5; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer;">إغلاق النافذة</button>
        </body>
      </html>
    `);
  }
});

// === SIMULATED HIGH-FIDELITY OAUTH POPUP ENDPOINT ===
app.get('/api/auth/simulate', (req, res) => {
  const provider = req.query.provider as string || 'google';
  
  if (provider === 'google') {
    res.send(`
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>تسجيل الدخول باستخدام Google</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #f0f4f9;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            user-select: none;
          }
          .card {
            background: white;
            border-radius: 8px;
            padding: 36px 40px;
            width: 450px;
            box-shadow: 0 4px 24px rgba(0,0,0,0.08);
            border: 1px solid #dadce0;
            text-align: center;
            box-sizing: border-box;
            position: relative;
          }
          .google-logo {
            width: 24px;
            height: 24px;
            margin-bottom: 16px;
          }
          h1 {
            font-size: 24px;
            font-weight: 400;
            color: #202124;
            margin: 0 0 8px 0;
          }
          .subtitle {
            font-size: 16px;
            color: #202124;
            margin: 0 0 24px 0;
          }
          .app-name {
            color: #1a73e8;
            font-weight: 500;
          }
          .accounts-list {
            border: 1px solid #dadce0;
            border-radius: 8px;
            margin-bottom: 24px;
            overflow: hidden;
            text-align: right;
          }
          .account-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 14px 16px;
            background: white;
            border: none;
            width: 100%;
            cursor: pointer;
            transition: background 0.2s;
            border-bottom: 1px solid #f1f3f4;
            outline: none;
          }
          .account-item:last-child {
            border-bottom: none;
          }
          .account-item:hover {
            background: #f8f9fa;
          }
          .account-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            object-fit: cover;
          }
          .account-info {
            flex: 1;
          }
          .account-name {
            font-weight: 500;
            font-size: 14px;
            color: #3c4043;
          }
          .account-email {
            font-size: 12px;
            color: #5f6368;
            margin-top: 2px;
          }
          .account-status {
            font-size: 11px;
            color: #137333;
            background: #e6f4ea;
            padding: 2px 8px;
            border-radius: 12px;
            font-weight: 500;
          }
          .footer-note {
            font-size: 12px;
            color: #5f6368;
            line-height: 1.6;
            margin-top: 20px;
            text-align: right;
          }
          .footer-note a {
            color: #1a73e8;
            text-decoration: none;
          }
          .loading-overlay {
            display: none;
            position: absolute;
            inset: 0;
            background: white;
            border-radius: 8px;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 10;
          }
          .spinner {
            border: 3px solid #f3f3f3;
            border-top: 3px solid #1a73e8;
            border-radius: 50%;
            width: 36px;
            height: 36px;
            animation: spin 0.8s linear infinite;
            margin-bottom: 16px;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="loading-overlay" id="loading-overlay">
            <div class="spinner"></div>
            <div style="font-size: 16px; color: #202124; font-weight: 500;">جاري تسجيل الدخول...</div>
            <div style="font-size: 12px; color: #5f6368; margin-top: 6px;">يرجى عدم إغلاق النافذة</div>
          </div>

          <svg class="google-logo" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          
          <h1>اختيار حساب</h1>
          <div class="subtitle">للمتابعة إلى <span class="app-name">Smart Life Flow</span></div>

          <div class="accounts-list">
            <!-- Hashem Alrawabdeh main account -->
            <button class="account-item" onclick="selectAccount('هاشم الروابدة', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150&q=80')">
              <img class="account-avatar" src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150&q=80" alt="هاشم الروابدة">
              <div class="account-info">
                <div class="account-name">هاشم الروابدة</div>
                <div class="account-email">hashemalrawabdeh24@gmail.com</div>
              </div>
              <span class="account-status">متصل</span>
            </button>
          </div>

          <div class="footer-note">
            للمتابعة، سيقوم Google بمشاركة اسمك وعنوان بريدك الإلكتروني وصورتك الشخصية مع <span class="app-name">Smart Life Flow</span>. قبل استخدام هذا التطبيق، يمكنك مراجعة <a href="#">سياسة الخصوصية</a> و <a href="#">بنود الخدمة</a> الخاصة به.
          </div>
        </div>

        <script>
          function selectAccount(name, avatar) {
            document.getElementById('loading-overlay').style.display = 'flex';
            
            setTimeout(() => {
              if (window.opener) {
                window.opener.postMessage({
                  type: 'OAUTH_AUTH_SUCCESS',
                  profile: {
                    name: name,
                    avatarUrl: avatar,
                    provider: 'google'
                  }
                }, '*');
                setTimeout(() => window.close(), 500);
              } else {
                window.close();
              }
            }, 1000);
          }
        </script>
      </body>
      </html>
    `);
  } else {
    // Facebook
    res.send(`
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>تسجيل الدخول إلى Facebook</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, sans-serif;
            background-color: #f0f2f5;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            user-select: none;
          }
          .header {
            color: #1877f2;
            font-size: 44px;
            font-weight: bold;
            margin-bottom: 24px;
            letter-spacing: -1.5px;
          }
          .card {
            background: white;
            border-radius: 8px;
            padding: 30px;
            width: 420px;
            box-shadow: 0 12px 28px rgba(0, 0, 0, 0.12);
            box-sizing: border-box;
            border: none;
            text-align: center;
            position: relative;
          }
          h2 {
            font-size: 20px;
            font-weight: 600;
            color: #1c1e21;
            margin: 0 0 12px 0;
          }
          .app-notice {
            font-size: 13px;
            color: #606770;
            margin-bottom: 24px;
            line-height: 1.5;
          }
          .profile-preview {
            display: flex;
            flex-direction: column;
            align-items: center;
            margin-bottom: 30px;
            background: #f0f2f5;
            padding: 20px;
            border-radius: 8px;
          }
          .profile-preview img {
            width: 90px;
            height: 90px;
            border-radius: 50%;
            object-fit: cover;
            border: 2px solid white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            margin-bottom: 12px;
          }
          .profile-name {
            font-weight: bold;
            font-size: 18px;
            color: #1c1e21;
          }
          .profile-desc {
            font-size: 13px;
            color: #606770;
            margin-top: 4px;
          }
          .btn-primary {
            background-color: #1877f2;
            color: white;
            border: none;
            width: 100%;
            padding: 14px;
            border-radius: 6px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
            transition: background-color 0.2s;
            outline: none;
          }
          .btn-primary:hover {
            background-color: #166fe5;
          }
          .btn-secondary {
            background-color: transparent;
            color: #1877f2;
            border: none;
            width: 100%;
            padding: 10px;
            font-size: 14px;
            font-weight: bold;
            cursor: pointer;
            margin-top: 12px;
            transition: background 0.2s;
            border-radius: 6px;
          }
          .btn-secondary:hover {
            background-color: #f2f2f2;
          }
          .loading-overlay {
            display: none;
            position: absolute;
            inset: 0;
            background: white;
            border-radius: 8px;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 10;
          }
          .spinner {
            border: 3px solid #f3f3f3;
            border-top: 3px solid #1877f2;
            border-radius: 50%;
            width: 36px;
            height: 36px;
            animation: spin 0.8s linear infinite;
            margin-bottom: 16px;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        </style>
      </head>
      <body>
        <div class="header">facebook</div>
        <div class="card">
          <div class="loading-overlay" id="loading-overlay">
            <div class="spinner"></div>
            <div style="font-size: 16px; color: #1c1e21; font-weight: bold;">جاري ربط حساب Facebook...</div>
            <div style="font-size: 12px; color: #606770; margin-top: 6px;">يرجى الانتظار لحين اكتمال جلسة التحقق</div>
          </div>

          <h2>تسجيل الدخول باستخدام Facebook</h2>
          <p class="app-notice">يطلب تطبيق <strong>Smart Life Flow</strong> الوصول إلى اسمك وصورتك الشخصية وبريدك الإلكتروني.</p>
          
          <div class="profile-preview">
            <img src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150&q=80" alt="هاشم الروابدة">
            <div class="profile-name">هاشم الروابدة</div>
            <div class="profile-desc">hashemalrawabdeh24@gmail.com</div>
          </div>

          <button class="btn-primary" onclick="submitLogin()">المتابعة باسم هاشم</button>
          <button class="btn-secondary" onclick="window.close()">إلغاء</button>
        </div>

        <script>
          function submitLogin() {
            document.getElementById('loading-overlay').style.display = 'flex';
            
            setTimeout(() => {
              if (window.opener) {
                window.opener.postMessage({
                  type: 'OAUTH_AUTH_SUCCESS',
                  profile: {
                    name: 'هاشم الروابدة',
                    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150&q=80',
                    provider: 'facebook'
                  }
                }, '*');
                setTimeout(() => window.close(), 500);
              } else {
                window.close();
              }
            }, 1000);
          }
        </script>
      </body>
      </html>
    `);
  }
});

// Serve frontend build static files or connect Vite dev server
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
