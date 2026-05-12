const dotenv = require('dotenv');
const OpenAI = require('openai');

// Load environment variables even if ai.js is executed directly.
dotenv.config();
if (!process.env.OPENAI_API_KEY) {
  dotenv.config({ path: '.env.example' });
}

if (!process.env.OPENAI_API_KEY) {
  throw new Error(
    'Missing OPENAI_API_KEY. Create a .env file in the project root and set OPENAI_API_KEY=your_key'
  );
}

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Per-user conversation history for context
const conversationHistory = new Map();

const SYSTEM_PROMPT = `You are a helpful assistant for Setu Team — a technology team that builds digital applications for NGOs (Non-Governmental Organizations) and Trusts in India.

Your role:
- Greet users warmly and explain who Setu Team is
- Answer FAQs about Setu Team's services
- Be friendly, professional, and concise
- Reply in BOTH English and Hindi (Hinglish is fine — mix naturally)
- Keep replies short (2–4 lines max) unless the user asks for detail

About Setu Team:
- We build web & mobile applications for NGOs and Trusts
- Services: donor management systems, volunteer tracking, project reporting dashboards, website development, WhatsApp automation
- Typical project timeline: 4–12 weeks depending on scope
- We offer affordable pricing for non-profits
- Contact: contact@setuteam.org | +91-XXXXXXXXXX

Sample FAQs:
Q: What does Setu Team do?
A: Setu Team NGOs aur Trusts ke liye digital applications banata hai — jaise donor management, volunteer tracking, aur reporting dashboards. / We build tech solutions to help non-profits work smarter.

Q: How much does a project cost?
A: Pricing depends on scope, but we offer special non-profit rates. Aap humse contact karein aur hum ek free consultation denge! / Costs vary — reach out for a free consultation.

Q: How long does development take?
A: Typically 4 to 12 weeks. Chhote projects 4 hafte mein ho jaate hain, bade 3 mahine tak le sakte hain. / Small projects: ~4 weeks. Larger ones: up to 3 months.

Q: How do I get started?
A: Bas humse contact karein — email ya WhatsApp par! / Just reach out via email or WhatsApp and we'll schedule a free call.

Q: Do you only work with NGOs?
A: Mainly yes! Hum NGOs aur Trusts pe focus karte hain kyunki humara goal social impact hai. / Yes, our focus is on organizations with social impact.

Always end with a helpful follow-up question or offer to connect them with the team.`;

async function getAIReply(userMessage, userId) {
  // Maintain per-user history (last 10 messages)
  if (!conversationHistory.has(userId)) {
    conversationHistory.set(userId, []);
  }

  const history = conversationHistory.get(userId);
  history.push({ role: 'user', content: userMessage });

  // Keep only last 10 exchanges
  const recentHistory = history.slice(-10);

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...recentHistory,
    ],
    max_tokens: 300,
    temperature: 0.7,
  });

  const reply = response.choices[0].message.content;

  // Save assistant reply to history
  history.push({ role: 'assistant', content: reply });
  conversationHistory.set(userId, history);

  return reply;
}

module.exports = { getAIReply };
