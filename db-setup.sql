-- ============================================
-- Setu Team WhatsApp Bot — Supabase DB Setup
-- Paste this into your Supabase SQL Editor
-- ============================================

-- 1. Bot Settings Table
CREATE TABLE IF NOT EXISTS bot_settings (
  id SERIAL PRIMARY KEY,
  bot_name TEXT DEFAULT 'Setu Assistant',
  welcome_message TEXT DEFAULT '👋 Namaste! Welcome to Setu Team.

We build digital applications for NGOs and Trusts.

How can we help you today? / Hum aapki kaise madad kar sakte hain? 😊',
  language TEXT DEFAULT 'hinglish',
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default settings
INSERT INTO bot_settings (id, bot_name, welcome_message)
VALUES (
  1,
  'Setu Assistant',
  '👋 Namaste! Welcome to *Setu Team*. 🙏

Hum NGOs aur Trusts ke liye digital applications banate hain.
We build tech solutions for social impact organizations.

How can we help you today? / Hum aapki kaise madad kar sakte hain? 😊'
)
ON CONFLICT (id) DO NOTHING;


-- 2. Conversations Log Table (for analytics)
CREATE TABLE IF NOT EXISTS conversations (
  id SERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,          -- WhatsApp JID (e.g. 91XXXXXXXXXX@s.whatsapp.net)
  user_message TEXT NOT NULL,
  bot_reply TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for querying by user
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created_at ON conversations(created_at DESC);


-- 3. Knowledge Base Table (optional: extend FAQs from DB)
CREATE TABLE IF NOT EXISTS knowledge_base (
  id SERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  language TEXT DEFAULT 'hinglish',
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed with Setu Team FAQs
INSERT INTO knowledge_base (question, answer) VALUES
(
  'What does Setu Team do?',
  'Setu Team NGOs aur Trusts ke liye digital applications banata hai — jaise donor management, volunteer tracking, aur project dashboards. / We build tech solutions to help non-profits work smarter and scale their impact. 💪'
),
(
  'How much does a project cost?',
  'Pricing project ke scope pe depend karta hai, but hum non-profits ke liye special affordable rates offer karte hain. / We offer non-profit rates. Reach out for a free consultation — no commitment! 🤝'
),
(
  'How long does development take?',
  'Typically 4 se 12 weeks. Chhote projects 4 hafte mein ho jaate hain, bade 3 mahine tak. / Small apps: ~4 weeks. Complex platforms: up to 3 months. ⏱️'
),
(
  'How do I get started?',
  'Bahut simple! Humse contact karein — email ya WhatsApp pe. Hum ek free discovery call schedule karenge. / Just reach out and we''ll set up a free call to understand your needs. 📞'
),
(
  'Do you only work with NGOs?',
  'Mainly yes! Hum NGOs, Trusts, aur social enterprises ke saath kaam karte hain kyunki humara mission social impact hai. / Our focus is organizations creating social change. 🌱'
),
(
  'What kind of applications do you build?',
  'Hum banate hain: donor management systems, volunteer portals, impact dashboards, websites, WhatsApp automation, aur custom apps. / Donor management, volunteer tracking, dashboards, websites, and WhatsApp bots! 🛠️'
),
(
  'How can I contact Setu Team?',
  'Aap humse contact kar sakte hain: 📧 contact@setuteam.org | 📱 WhatsApp pe yahan message karein. Hum 24 ghante mein reply karte hain! / Email us or message here — we reply within 24 hours.'
);


-- 4. Row Level Security (basic — tighten for production)
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_base ENABLE ROW LEVEL SECURITY;

-- Allow anon key to read settings and knowledge base
CREATE POLICY "Public read bot_settings" ON bot_settings FOR SELECT USING (true);
CREATE POLICY "Public read knowledge_base" ON knowledge_base FOR SELECT USING (active = true);

-- Allow anon key to insert conversations (logs)
CREATE POLICY "Public insert conversations" ON conversations FOR INSERT WITH CHECK (true);

-- Allow anon key to read conversations (for dashboard — restrict in production)
CREATE POLICY "Public read conversations" ON conversations FOR SELECT USING (true);


-- ============================================
-- Done! Run this once in Supabase SQL Editor.
-- ============================================
