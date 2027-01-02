'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const android = location.origin === 'https://chat.agora.invalid';
  const desktop = window.agoraChat;
  const native = android || !!desktop;
  const endpoints = {
    openai: 'https://api.openai.com/v1/chat/completions',
    google: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    anthropic: 'https://api.anthropic.com/v1/messages',
  };
  let channel,
    config,
    active,
    serial = 0,
    turns = [];
  function selection() {
    const kind = $('provider').value;
    $('endpoint').readOnly = !!endpoints[kind];
    $('endpoint').value = endpoints[kind] || '';
    $('endpoint').placeholder =
      kind === 'messages' ? 'https://…/v1/messages' : 'https://…/v1/chat/completions';
    $('model').value = $('token').value = $('problem').textContent = '';
  }
  $('provider').onchange = selection;
  $('endpoint').oninput = () => {
    $('token').value = '';
  };
  if (native) {
    $('hint').textContent =
      'Use a restricted personal token for this endpoint. Your provider may charge for messages. AGORA does not save your token or chat.';
    $('back').onclick = (e) => {
      e.preventDefault();
      if (desktop) desktop.close();
      else channel?.postMessage('close');
    };
    if (android)
      window.addEventListener('message', (e) => {
        if (e.data !== 'ready' || !e.ports[0] || channel) return;
        channel = e.ports[0];
        channel.onmessage = (e) => {
          const reply = JSON.parse(e.data);
          if (active && reply.id === active.id) active.receive(reply);
        };
      });
  } else {
    $('token').placeholder = 'Short-lived gateway token';
  }
  function issue(id, message) {
    $('problem').textContent = message;
    $(id).focus();
  }
  $('start').onclick = () => {
    let url;
    const endpoint = $('endpoint').value.trim();
    try {
      url = new URL(endpoint);
    } catch {
      return issue('endpoint', 'Enter a complete HTTPS endpoint.');
    }
    if (
      !/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?\/[^\s?#\\]+$/i.test(endpoint) ||
      url.username ||
      url.password ||
      url.protocol !== 'https:'
    )
      return issue(
        'endpoint',
        'Use an HTTPS endpoint with a path, without credentials, query parameters or fragments.',
      );
    const model = $('model').value.trim();
    if (!model) return issue('model', 'Enter a model ID from your provider.');
    const token = $('token').value.trim();
    if (!/^[!-~]+$/.test(token)) return issue('token', 'Enter a token with no spaces.');
    if (android && !channel)
      return issue('provider', 'Chat is still starting. Try again in a moment.');
    const kind = $('provider').value;
    config = { url: url.href, model, token, claude: kind === 'anthropic' || kind === 'messages' };
    $('token').value = '';
    $('problem').textContent = '';
    $('host').textContent = config.url;
    $('name').textContent = model;
    $('setup').hidden = true;
    $('thread').hidden = $('disconnect').hidden = $('reset').hidden = false;
    $('draft').focus();
  };
  function message(role, content) {
    const block = document.createElement('article'),
      label = document.createElement('b'),
      body = document.createElement('p');
    block.className = role;
    label.textContent = role === 'user' ? 'You' : config.model;
    body.textContent = content;
    block.append(label, body);
    if (role === 'assistant') {
      const copy = document.createElement('button');
      copy.textContent = 'Copy reply';
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(content);
          copy.textContent = 'Copied';
        } catch {
          const range = document.createRange();
          range.selectNodeContents(body);
          getSelection().removeAllRanges();
          getSelection().addRange(range);
          copy.textContent = 'Select and copy';
        }
      };
      block.append(copy);
    }
    $('messages').append(block);
    $('welcome').hidden = true;
    block.scrollIntoView({ block: 'start' });
    return block;
  }
  function busy(state, note = '') {
    $('stop').hidden = !state;
    $('send').hidden = state;
    $('draft').readOnly = state;
    $('status').classList.toggle('busy', state);
    $('status').textContent = note;
  }
  function cancel() {
    if (!active) return;
    const current = active;
    active = null;
    current.controller.abort();
    if (desktop) desktop.stop();
    if (channel) {
      channel.postMessage('stop');
      current.receive({ status: 0 });
    }
    current.bubble.remove();
    $('draft').value = current.prompt;
    busy(false, 'Stopped. The provider may already have received this message.');
  }
  function reset() {
    cancel();
    turns = [];
    $('messages').replaceChildren();
    $('welcome').hidden = false;
    $('draft').value = '';
    busy(false);
  }
  function disconnect() {
    reset();
    config = null;
    $('name').textContent = $('host').textContent = '';
    $('setup').hidden = false;
    $('thread').hidden = $('disconnect').hidden = $('reset').hidden = true;
    $('provider').selectedIndex = 0;
    selection();
  }
  window.addEventListener('pagehide', disconnect);
  $('disconnect').onclick = () => {
    disconnect();
    $('provider').focus();
  };
  $('reset').onclick = () => {
    reset();
    $('draft').focus();
  };
  $('stop').onclick = cancel;
  for (const button of document.querySelectorAll('[data-prompt]'))
    button.onclick = () => {
      $('draft').value = button.dataset.prompt;
      $('draft').focus();
    };
  async function browser(request, signal) {
    const { url, token, claude, body } = request;
    const auth = claude
      ? { 'x-api-key': token, 'anthropic-version': '2023-06-01' }
      : { Authorization: 'Bearer ' + token };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...auth },
      body,
      signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      cache: 'no-store',
    });
    if (!res.ok) return { status: res.status };
    const reader = res.body.getReader(),
      decoder = new TextDecoder();
    let bytes = 0,
      text = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if ((bytes += value.length) > 1048576) {
        await reader.cancel();
        return { status: 413 };
      }
      text += decoder.decode(value, { stream: true });
    }
    return { status: res.status, text: text + decoder.decode() };
  }
  const problems = {
    400: 'Check the model ID and API format.',
    401: 'Token rejected. Disconnect and check your credentials.',
    403: 'Access denied. Check your token and model permissions.',
    404: 'Endpoint or model unavailable. Check both with your provider.',
    413: 'Message or reply too large. Try a shorter prompt or start a new chat.',
    429: 'Provider limit reached. Check quota or try again later.',
  };
  async function send() {
    const prompt = $('draft').value.trim();
    if (!config || active || !prompt) return;
    const { model, claude, url, token } = config;
    const user = { role: 'user', content: prompt };
    const payload = { model, messages: [...turns, user] };
    if (claude) payload.max_tokens = 2048;
    const body = JSON.stringify(payload);
    if (new TextEncoder().encode(body).length > 400000) return busy(false, problems[413]);
    const request = { id: ++serial, token, claude, url, body };
    const bubble = message('user', prompt);
    const operation = { id: serial, controller: new AbortController(), bubble, prompt };
    active = operation;
    busy(true, 'Waiting for ' + model + '…');
    $('draft').value = '';
    const timeout = setTimeout(() => {
      if (active === operation) {
        cancel();
        $('draft').value = prompt;
        busy(false, 'Request timed out. Try a shorter message.');
      }
    }, 90000);
    const failure = native
      ? 'Unable to reach the endpoint. Check the address and your connection.'
      : 'Browser request failed. Use a CORS-enabled HTTPS gateway or the AGORA app.';
    let error = failure;
    try {
      const response = desktop
        ? await desktop.post(request)
        : channel
          ? await new Promise((resolve) => {
              operation.receive = resolve;
              channel.postMessage(JSON.stringify(request));
            })
          : await browser(request, operation.controller.signal);
      if (active !== operation) return;
      if (!response.status || response.status < 200 || response.status >= 300) {
        if (response.status)
          error =
            problems[response.status] ||
            'Provider returned HTTP ' + response.status + '. Check your connection settings.';
        throw Error();
      }
      error = 'No text reply. Check the model ID and API format.';
      const data = JSON.parse(response.text);
      const result = claude
        ? data.content
            .filter((x) => x.type === 'text')
            .map((x) => x.text)
            .join('\n')
        : data.choices[0].message.content;
      if (typeof result !== 'string' || !result.trim()) throw Error();
      const reply = result.split(token).join('[redacted]');
      message('assistant', reply);
      turns = [...turns, user, { role: 'assistant', content: reply }].slice(-12);
      busy(false);
    } catch {
      if (active === operation) {
        bubble.remove();
        $('draft').value = prompt;
        busy(false, error);
      }
    } finally {
      clearTimeout(timeout);
      if (active === operation) {
        active = null;
        $('draft').focus();
      }
    }
  }
  $('send').onclick = send;
  $('draft').onkeydown = (e) => {
    if (
      e.key === 'Enter' &&
      !e.shiftKey &&
      !e.isComposing &&
      !matchMedia('(pointer: coarse)').matches
    ) {
      e.preventDefault();
      void send();
    }
  };
  selection();
})();
