const urls = [
  'https://chatgpt.com',
  'https://chatgpt.com/dots/start',
  'https://chatgpt.com/gpts',
  'https://claude.ai',
  'https://claude.ai/projects',
  'https://grok.com',
  'https://gemini.google.com',
  'https://aistudio.google.com',
  'https://notebooklm.google.com',
  'https://copilot.microsoft.com',
  'https://www.perplexity.ai',
  'https://chat.deepseek.com',
  'https://chat.mistral.ai',
  'https://huggingface.co/chat',
  'https://poe.com',
  'https://www.meta.ai',
];

for (const url of urls) {
  try {
    const response = await fetch(url, { redirect: 'follow', method: 'GET' });
    console.log(`${response.status} ${response.url} <= ${url}`);
  } catch (error) {
    console.log(`ERR ${url} ${error instanceof Error ? error.message : error}`);
  }
}
