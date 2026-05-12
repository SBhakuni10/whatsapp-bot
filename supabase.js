const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

/**
 * Fetch bot settings from the database (welcome message, bot name, etc.)
 */
async function getBotSettings() {
  try {
    const { data, error } = await supabase
      .from('bot_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (error) {
      console.warn('Could not fetch bot settings, using defaults:', error.message);
      return null;
    }
    return data;
  } catch (err) {
    console.warn('Supabase getBotSettings error:', err.message);
    return null;
  }
}

/**
 * Log each conversation turn to Supabase for analytics
 */
async function logConversation(userId, userMessage, botReply) {
  try {
    const { error } = await supabase.from('conversations').insert([
      {
        user_id: userId,
        user_message: userMessage,
        bot_reply: botReply,
        created_at: new Date().toISOString(),
      },
    ]);

    if (error) {
      console.warn('Could not log conversation:', error.message);
    }
  } catch (err) {
    console.warn('Supabase logConversation error:', err.message);
  }
}

/**
 * Search knowledge base for relevant FAQ answers (optional enhancement)
 */
async function searchKnowledgeBase(query) {
  try {
    const { data, error } = await supabase
      .from('knowledge_base')
      .select('question, answer')
      .ilike('question', `%${query}%`)
      .limit(3);

    if (error || !data?.length) return null;
    return data;
  } catch (err) {
    console.warn('Supabase searchKnowledgeBase error:', err.message);
    return null;
  }
}

module.exports = { getBotSettings, logConversation, searchKnowledgeBase };
