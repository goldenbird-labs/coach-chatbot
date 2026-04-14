(function () {
  'use strict';

  const currentScript = document.currentScript || (function () {
    const s = document.getElementsByTagName('script');
    return s[s.length - 1];
  })();

  const BASE_URL = currentScript.src
    ? currentScript.src.replace(/\/widget\.js.*$/, '')
    : window.location.origin;

  const API_URL = BASE_URL + '/api/chat';
  let config    = {};
  let leadData  = {};

  let SESSION = sessionStorage.getItem('coach_sid');
  if (!SESSION) {
    SESSION = 'sid_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem('coach_sid', SESSION);
  }

  /* ─── CSS ─────────────────────────────────────────────────────── */
  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Playfair+Display:wght@500&display=swap');

    #cw { all: unset; font-family: 'DM Sans', system-ui, sans-serif; }
    #cw *, #cw *::before, #cw *::after { box-sizing: border-box; margin: 0; padding: 0; }

    #cw-fab {
      position: fixed; bottom: 28px; right: 28px;
      display: flex; align-items: center; gap: 10px;
      background: #2c4a3e; color: #fff; border: none;
      border-radius: 50px; padding: 13px 20px 13px 16px;
      font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 500;
      cursor: pointer; z-index: 99998;
      box-shadow: 0 8px 28px rgba(44,74,62,.35);
      transition: transform .2s, box-shadow .2s, background .2s;
      letter-spacing: .01em;
    }
    #cw-fab:hover { transform: translateY(-2px); box-shadow: 0 12px 36px rgba(44,74,62,.44); }
    #cw-fab .fab-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #7ddc82; animation: cw-pulse 2.2s ease-in-out infinite; flex-shrink: 0;
    }
    @keyframes cw-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(.85)} }
    #cw-fab .fab-label { white-space: nowrap; }
    #cw-fab .fab-close { display: none; font-size: 18px; line-height: 1; }
    #cw-fab.open .fab-dot, #cw-fab.open .fab-label { display: none; }
    #cw-fab.open .fab-close { display: block; }
    #cw-fab.open { padding: 13px 18px; background: #3d6654; }

    #cw-badge {
      position: absolute; top: -5px; right: -5px;
      min-width: 20px; height: 20px;
      background: #e53935; border: 2px solid #fff; border-radius: 50px;
      font-size: 11px; font-weight: 600; color: #fff;
      display: none; align-items: center; justify-content: center;
      padding: 0 4px; font-family: 'DM Sans', sans-serif;
    }
    #cw-badge.show { display: flex; }

    #cw-panel {
      position: fixed; bottom: 88px; right: 28px;
      width: 368px; height: auto; max-height: 560px;
      display: flex; flex-direction: column;
      background: #faf8f5; border-radius: 24px; overflow: hidden;
      box-shadow: 0 2px 4px rgba(0,0,0,.04), 0 8px 24px rgba(44,74,62,.12), 0 32px 64px rgba(44,74,62,.16);
      z-index: 99999; opacity: 0; transform: translateY(20px) scale(.96);
      pointer-events: none;
      transition: opacity .28s ease, transform .32s cubic-bezier(.22,1,.36,1);
      max-width: calc(100vw - 44px);
    }
    #cw-panel.open { opacity: 1; transform: translateY(0) scale(1); pointer-events: all; }

    #cw-head {
      flex-shrink: 0; background: #2c4a3e;
      padding: 16px 16px 14px;
    }
    #cw-head-top { display: flex; align-items: center; gap: 12px; }
    #cw-ava {
      width: 44px; height: 44px; border-radius: 50%;
      background: rgba(255,255,255,.12); border: 2px solid rgba(255,255,255,.2);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; font-size: 20px;
    }
    #cw-head-info { flex: 1; }
    #cw-head-name {
      font-family: 'Playfair Display', serif;
      font-size: 16px; color: #fff; font-weight: 500; line-height: 1.2;
    }
    #cw-head-sub {
      font-size: 12px; color: rgba(255,255,255,.6);
      margin-top: 2px; display: flex; align-items: center; gap: 5px;
    }
    #cw-head-sub .dot {
      width: 6px; height: 6px; border-radius: 50%; background: #7ddc82; display: inline-block;
    }
    #cw-book-btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 7px 12px; gap: 5px;
      background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.2);
      border-radius: 20px; text-decoration: none; color: #fff;
      font-size: 11.5px; font-weight: 500; font-family: 'DM Sans', sans-serif;
      transition: background .18s; white-space: nowrap; flex-shrink: 0;
    }
    #cw-book-btn:hover { background: rgba(255,255,255,.22); }

    #cw-msgs {
      flex: 1; overflow-y: auto; padding: 14px 12px;
      display: flex; flex-direction: column; gap: 4px;
      background: #faf8f5; min-height: 360px;
    }
    #cw-msgs::-webkit-scrollbar { width: 0; }

    .cw-row { display: flex; flex-direction: column; width: 100%; padding: 3px 0; animation: cw-in .22s ease; }
    @keyframes cw-in { from{opacity:0;transform:translateY(4px)} to{opacity:1;transform:none} }
    .cw-row.bot  { align-items: flex-start; }
    .cw-row.user { align-items: flex-end; }

    .cw-sender {
      font-size: 10.5px; font-weight: 600; color: #7c9885;
      margin-bottom: 3px; padding: 0 2px;
      letter-spacing: .04em; text-transform: uppercase;
    }
    .cw-bubble {
      max-width: 82%; padding: 4px 2px;
      font-size: 13.5px; line-height: 1.6; word-break: break-word;
    }
    .cw-row.bot .cw-bubble { color: #1a2e25; }
    .cw-row.user .cw-bubble { color: #2c4a3e; font-weight: 500; }
    .cw-time { font-size: 10px; color: #a0b8ad; margin-top: 3px; padding: 0 2px; }

    .cw-meeting-card {
      margin-top: 8px;
      display: inline-flex; align-items: center; gap: 7px;
      background: #f0f6f3; border: 1.5px solid #7c9885;
      border-radius: 10px; padding: 9px 13px;
      text-decoration: none; color: #2c4a3e;
      font-size: 12.5px; font-weight: 600; font-family: 'DM Sans', sans-serif;
      transition: background .15s, transform .12s;
    }
    .cw-meeting-card:hover { background: #ddeee6; transform: translateY(-1px); }

    #cw-typing { width: 100%; text-align: left; padding: 3px 0; display: none; }
    #cw-typing.show { display: block; }
    #cw-typing-inner {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 4px 2px;
    }
    .cw-d {
      width: 6px; height: 6px; border-radius: 50%;
      background: #7c9885; animation: cw-b 1.1s ease-in-out infinite;
    }
    .cw-d:nth-child(2){animation-delay:.16s} .cw-d:nth-child(3){animation-delay:.32s}
    @keyframes cw-b { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-5px)} }

    #cw-chips {
      padding: 0 10px 8px;
      display: flex; flex-wrap: wrap; gap: 6px;
      background: #faf8f5;
    }
    #cw-chips.hidden { display: none; }
    .cw-chip {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 6px 12px; background: #fff;
      border: 1.5px solid rgba(44,74,62,.18); border-radius: 50px;
      font-size: 11.5px; font-weight: 500; color: #2c4a3e;
      cursor: pointer; font-family: 'DM Sans', sans-serif;
      transition: background .15s, border-color .15s, transform .12s; white-space: nowrap;
    }
    .cw-chip:hover { background: #f0f6f3; border-color: #7c9885; transform: translateY(-1px); }

    #cw-bar {
      flex-shrink: 0; background: #fff;
      border-top: 1px solid rgba(44,74,62,.08);
      padding: 10px 12px; display: flex; align-items: flex-end; gap: 8px;
    }
    #cw-input {
      flex: 1; background: #faf8f5;
      border: 1.5px solid transparent; border-radius: 14px;
      padding: 9px 13px; font-size: 13px;
      font-family: 'DM Sans', sans-serif; color: #1a2e25;
      resize: none; outline: none;
      min-height: 40px; max-height: 90px; line-height: 1.5;
      transition: border-color .15s, background .15s;
    }
    #cw-input::placeholder { color: #a0b8ad; }
    #cw-input:focus { border-color: rgba(44,74,62,.3); background: #fff; }
    #cw-send {
      width: 40px; height: 40px; border-radius: 12px;
      background: #2c4a3e; border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; transition: background .15s, transform .12s;
    }
    #cw-send:hover { background: #3d6654; transform: scale(1.05); }
    #cw-send:disabled { background: #c5d5cc; cursor: default; transform: none; }

    #cw-foot {
      flex-shrink: 0; text-align: center;
      padding: 4px 0 7px; background: #fff;
      font-size: 10.5px; color: #b0c4ba;
      font-family: 'DM Sans', sans-serif;
    }
    #cw-foot a { color: #7c9885; text-decoration: none; font-weight: 500; }

    /* ── Intake form (widget) ── */
    #cw-intake {
      overflow-y: auto;
      padding: 20px 18px 16px;
      display: flex; flex-direction: column;
      background: #faf8f5;
    }
    .cw-field { margin-bottom: 11px; }
    .cw-field label {
      display: block; font-size: 10.5px; font-weight: 600;
      color: #2c4a3e; letter-spacing: .05em;
      text-transform: uppercase; margin-bottom: 5px;
    }
    .cw-field input, .cw-field select {
      width: 100%; background: #fff;
      border: 1.5px solid rgba(44,74,62,.15);
      border-radius: 12px; padding: 12px 14px;
      font-size: 14px; font-family: 'DM Sans', sans-serif;
      color: #1a2e25; outline: none;
      transition: border-color .15s, box-shadow .15s; appearance: none;
    }
    .cw-field input:focus, .cw-field select:focus {
      border-color: #7c9885;
      box-shadow: 0 0 0 3px rgba(124,152,133,.12);
    }
    .cw-phone-row { display: flex; gap: 6px; }
    .cw-phone-row select { width: 118px; flex-shrink: 0; }
    .cw-phone-row input { flex: 1; }
    .cw-or {
      text-align: center; font-size: 11px; color: #a0b8ad;
      margin: 4px 0 11px; position: relative;
    }
    .cw-or::before, .cw-or::after {
      content: ''; position: absolute; top: 50%;
      width: 40%; height: 1px; background: rgba(44,74,62,.1);
    }
    .cw-or::before { left: 0; } .cw-or::after { right: 0; }
    .cw-field-err { font-size: 10.5px; color: #e57373; margin-top: 3px; display: none; }
    #cw-intake-submit {
      width: 100%; padding: 12px;
      background: #2c4a3e; color: #fff; border: none;
      border-radius: 12px; font-size: 13.5px; font-weight: 600;
      font-family: 'DM Sans', sans-serif; cursor: pointer;
      margin-top: 6px;
      box-shadow: 0 4px 14px rgba(44,74,62,.25);
      transition: background .15s, transform .15s;
    }
    #cw-intake-submit:hover { background: #3d6654; transform: translateY(-1px); }
    .cw-intake-trust {
      display: flex; align-items: center; justify-content: center; gap: 5px;
      font-size: 11px; color: #a0b8ad; margin-top: 10px;
    }

    /* ── Action screen (widget) ── */
    #cw-action {
      flex: 1; display: none;
      flex-direction: column; align-items: center;
      justify-content: center; padding: 20px 14px;
      text-align: center; background: #faf8f5;
    }
    #cw-action h3 {
      font-family: 'Playfair Display', serif;
      font-size: 15px; font-weight: 500;
      color: #2c4a3e; margin-bottom: 6px;
    }
    #cw-action p { font-size: 12px; color: #8a9e94; margin-bottom: 20px; line-height: 1.5; }
    .cw-action-btn {
      display: flex; align-items: center; gap: 12px;
      width: 100%; padding: 14px 16px;
      border-radius: 14px; border: 1.5px solid rgba(44,74,62,.15);
      background: #fff; cursor: pointer;
      font-family: 'DM Sans', sans-serif; text-align: left;
      margin-bottom: 10px; transition: border-color .15s, box-shadow .15s, transform .12s;
      text-decoration: none; color: #1a2e25;
    }
    .cw-action-btn:hover {
      border-color: #7c9885;
      box-shadow: 0 4px 16px rgba(44,74,62,.1);
      transform: translateY(-1px);
    }
    .cw-action-icon {
      width: 40px; height: 40px; border-radius: 10px;
      background: #f0f6f3;
      display: flex; align-items: center; justify-content: center;
      font-size: 20px; flex-shrink: 0;
    }
    .cw-action-text strong { display: block; font-size: 13px; font-weight: 600; color: #2c4a3e; margin-bottom: 2px; }
    .cw-action-text span   { font-size: 11.5px; color: #8a9e94; }

    @media(max-width:480px){
      #cw-panel { width: calc(100vw - 20px); right: 10px; bottom: 80px; height: calc(100svh - 108px); border-radius: 20px; }
      #cw-fab { right: 14px; bottom: 18px; }
    }
  `;

  /* ─── HTML ─────────────────────────────────────────────────────── */
  function build() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'cw';
    root.innerHTML = `
      <button id="cw-fab" aria-label="Chat with us">
        <span class="fab-dot"></span>
        <span class="fab-label">Let's talk</span>
        <span class="fab-close">✕</span>
        <span id="cw-badge"></span>
      </button>

      <div id="cw-panel" role="dialog" aria-label="Chat">
        <div id="cw-head">
          <div id="cw-head-top">
            <div id="cw-ava">🌿</div>
            <div id="cw-head-info">
              <div id="cw-head-name">Aria</div>
              <div id="cw-head-sub"><span class="dot"></span><span id="cw-sub">Here to help</span></div>
            </div>
            <a id="cw-book-btn" href="#" target="_blank" rel="noopener noreferrer">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              Book a call
            </a>
          </div>
        </div>

        <div id="cw-intake">
          <div style="margin-bottom:18px">
            <div style="font-family:'Playfair Display',serif;font-size:16px;font-weight:500;color:#2c4a3e;margin-bottom:4px">Just a few quick details</div>
            <div style="font-size:12px;color:#8a9e94;line-height:1.5">So we can personalise your experience and follow up properly.</div>
          </div>

          <div class="cw-field">
            <label>Full Name</label>
            <input type="text" id="cw-f-name" placeholder="  Jane Smith" autocomplete="name" />
            <div class="cw-field-err" id="cw-err-name">Please enter your name.</div>
          </div>
          <div class="cw-field">
            <label>Country</label>
            <select id="cw-f-country">
              <option value="">Select country…</option>
              <option>United Kingdom</option>
              <option>United States</option>
              <option>Canada</option>
              <option>Australia</option>
              <option>India</option>
              <option>United Arab Emirates</option>
              <option>Germany</option>
              <option>France</option>
              <option>Netherlands</option>
              <option>Singapore</option>
              <option>South Africa</option>
              <option>Other</option>
            </select>
            <div class="cw-field-err" id="cw-err-country">Please select your country.</div>
          </div>
          <div class="cw-field">
            <label>Email</label>
            <input type="email" id="cw-f-email" placeholder="  jane@example.com" autocomplete="email" />
          </div>
          <div class="cw-or">or</div>
          <div class="cw-field">
            <label>Phone (with country code)</label>
            <div class="cw-phone-row">
              <select id="cw-f-dial">
                <option value="+44">🇬🇧 +44 UK</option>
                <option value="+1">🇺🇸 +1 USA</option>
                <option value="+1">🇨🇦 +1 Canada</option>
                <option value="+61">🇦🇺 +61 Australia</option>
                <option value="+91">🇮🇳 +91 India</option>
                <option value="+971">🇦🇪 +971 UAE</option>
                <option value="+49">🇩🇪 +49 Germany</option>
                <option value="+33">🇫🇷 +33 France</option>
                <option value="+31">🇳🇱 +31 Netherlands</option>
                <option value="+65">🇸🇬 +65 Singapore</option>
                <option value="+27">🇿🇦 +27 South Africa</option>
                <option value="+93">🇦🇫 +93 Afghanistan</option>
                <option value="+355">🇦🇱 +355 Albania</option>
                <option value="+213">🇩🇿 +213 Algeria</option>
                <option value="+376">🇦🇩 +376 Andorra</option>
                <option value="+244">🇦🇴 +244 Angola</option>
                <option value="+54">🇦🇷 +54 Argentina</option>
                <option value="+374">🇦🇲 +374 Armenia</option>
                <option value="+43">🇦🇹 +43 Austria</option>
                <option value="+994">🇦🇿 +994 Azerbaijan</option>
                <option value="+1-242">🇧🇸 +1 Bahamas</option>
                <option value="+973">🇧🇭 +973 Bahrain</option>
                <option value="+880">🇧🇩 +880 Bangladesh</option>
                <option value="+375">🇧🇾 +375 Belarus</option>
                <option value="+32">🇧🇪 +32 Belgium</option>
                <option value="+501">🇧🇿 +501 Belize</option>
                <option value="+229">🇧🇯 +229 Benin</option>
                <option value="+975">🇧🇹 +975 Bhutan</option>
                <option value="+591">🇧🇴 +591 Bolivia</option>
                <option value="+387">🇧🇦 +387 Bosnia &amp; Herzegovina</option>
                <option value="+267">🇧🇼 +267 Botswana</option>
                <option value="+55">🇧🇷 +55 Brazil</option>
                <option value="+673">🇧🇳 +673 Brunei</option>
                <option value="+359">🇧🇬 +359 Bulgaria</option>
                <option value="+226">🇧🇫 +226 Burkina Faso</option>
                <option value="+257">🇧🇮 +257 Burundi</option>
                <option value="+238">🇨🇻 +238 Cape Verde</option>
                <option value="+855">🇰🇭 +855 Cambodia</option>
                <option value="+237">🇨🇲 +237 Cameroon</option>
                <option value="+236">🇨🇫 +236 Central African Republic</option>
                <option value="+235">🇹🇩 +235 Chad</option>
                <option value="+56">🇨🇱 +56 Chile</option>
                <option value="+86">🇨🇳 +86 China</option>
                <option value="+57">🇨🇴 +57 Colombia</option>
                <option value="+269">🇰🇲 +269 Comoros</option>
                <option value="+243">🇨🇩 +243 Congo (DRC)</option>
                <option value="+242">🇨🇬 +242 Congo (Republic)</option>
                <option value="+506">🇨🇷 +506 Costa Rica</option>
                <option value="+385">🇭🇷 +385 Croatia</option>
                <option value="+53">🇨🇺 +53 Cuba</option>
                <option value="+357">🇨🇾 +357 Cyprus</option>
                <option value="+420">🇨🇿 +420 Czech Republic</option>
                <option value="+45">🇩🇰 +45 Denmark</option>
                <option value="+253">🇩🇯 +253 Djibouti</option>
                <option value="+1-809">🇩🇴 +1 Dominican Republic</option>
                <option value="+593">🇪🇨 +593 Ecuador</option>
                <option value="+20">🇪🇬 +20 Egypt</option>
                <option value="+503">🇸🇻 +503 El Salvador</option>
                <option value="+240">🇬🇶 +240 Equatorial Guinea</option>
                <option value="+291">🇪🇷 +291 Eritrea</option>
                <option value="+372">🇪🇪 +372 Estonia</option>
                <option value="+268">🇸🇿 +268 Eswatini</option>
                <option value="+251">🇪🇹 +251 Ethiopia</option>
                <option value="+679">🇫🇯 +679 Fiji</option>
                <option value="+358">🇫🇮 +358 Finland</option>
                <option value="+241">🇬🇦 +241 Gabon</option>
                <option value="+220">🇬🇲 +220 Gambia</option>
                <option value="+995">🇬🇪 +995 Georgia</option>
                <option value="+233">🇬🇭 +233 Ghana</option>
                <option value="+30">🇬🇷 +30 Greece</option>
                <option value="+502">🇬🇹 +502 Guatemala</option>
                <option value="+224">🇬🇳 +224 Guinea</option>
                <option value="+245">🇬🇼 +245 Guinea-Bissau</option>
                <option value="+592">🇬🇾 +592 Guyana</option>
                <option value="+509">🇭🇹 +509 Haiti</option>
                <option value="+504">🇭🇳 +504 Honduras</option>
                <option value="+36">🇭🇺 +36 Hungary</option>
                <option value="+354">🇮🇸 +354 Iceland</option>
                <option value="+62">🇮🇩 +62 Indonesia</option>
                <option value="+98">🇮🇷 +98 Iran</option>
                <option value="+964">🇮🇶 +964 Iraq</option>
                <option value="+353">🇮🇪 +353 Ireland</option>
                <option value="+972">🇮🇱 +972 Israel</option>
                <option value="+39">🇮🇹 +39 Italy</option>
                <option value="+1-876">🇯🇲 +1 Jamaica</option>
                <option value="+81">🇯🇵 +81 Japan</option>
                <option value="+962">🇯🇴 +962 Jordan</option>
                <option value="+7">🇰🇿 +7 Kazakhstan</option>
                <option value="+254">🇰🇪 +254 Kenya</option>
                <option value="+686">🇰🇮 +686 Kiribati</option>
                <option value="+383">🇽🇰 +383 Kosovo</option>
                <option value="+965">🇰🇼 +965 Kuwait</option>
                <option value="+996">🇰🇬 +996 Kyrgyzstan</option>
                <option value="+856">🇱🇦 +856 Laos</option>
                <option value="+371">🇱🇻 +371 Latvia</option>
                <option value="+961">🇱🇧 +961 Lebanon</option>
                <option value="+266">🇱🇸 +266 Lesotho</option>
                <option value="+231">🇱🇷 +231 Liberia</option>
                <option value="+218">🇱🇾 +218 Libya</option>
                <option value="+423">🇱🇮 +423 Liechtenstein</option>
                <option value="+370">🇱🇹 +370 Lithuania</option>
                <option value="+352">🇱🇺 +352 Luxembourg</option>
                <option value="+261">🇲🇬 +261 Madagascar</option>
                <option value="+265">🇲🇼 +265 Malawi</option>
                <option value="+60">🇲🇾 +60 Malaysia</option>
                <option value="+960">🇲🇻 +960 Maldives</option>
                <option value="+223">🇲🇱 +223 Mali</option>
                <option value="+356">🇲🇹 +356 Malta</option>
                <option value="+222">🇲🇷 +222 Mauritania</option>
                <option value="+230">🇲🇺 +230 Mauritius</option>
                <option value="+52">🇲🇽 +52 Mexico</option>
                <option value="+691">🇫🇲 +691 Micronesia</option>
                <option value="+373">🇲🇩 +373 Moldova</option>
                <option value="+377">🇲🇨 +377 Monaco</option>
                <option value="+976">🇲🇳 +976 Mongolia</option>
                <option value="+382">🇲🇪 +382 Montenegro</option>
                <option value="+212">🇲🇦 +212 Morocco</option>
                <option value="+258">🇲🇿 +258 Mozambique</option>
                <option value="+95">🇲🇲 +95 Myanmar</option>
                <option value="+264">🇳🇦 +264 Namibia</option>
                <option value="+977">🇳🇵 +977 Nepal</option>
                <option value="+64">🇳🇿 +64 New Zealand</option>
                <option value="+505">🇳🇮 +505 Nicaragua</option>
                <option value="+227">🇳🇪 +227 Niger</option>
                <option value="+234">🇳🇬 +234 Nigeria</option>
                <option value="+47">🇳🇴 +47 Norway</option>
                <option value="+968">🇴🇲 +968 Oman</option>
                <option value="+92">🇵🇰 +92 Pakistan</option>
                <option value="+507">🇵🇦 +507 Panama</option>
                <option value="+675">🇵🇬 +675 Papua New Guinea</option>
                <option value="+595">🇵🇾 +595 Paraguay</option>
                <option value="+51">🇵🇪 +51 Peru</option>
                <option value="+63">🇵🇭 +63 Philippines</option>
                <option value="+48">🇵🇱 +48 Poland</option>
                <option value="+351">🇵🇹 +351 Portugal</option>
                <option value="+974">🇶🇦 +974 Qatar</option>
                <option value="+40">🇷🇴 +40 Romania</option>
                <option value="+7">🇷🇺 +7 Russia</option>
                <option value="+250">🇷🇼 +250 Rwanda</option>
                <option value="+966">🇸🇦 +966 Saudi Arabia</option>
                <option value="+221">🇸🇳 +221 Senegal</option>
                <option value="+381">🇷🇸 +381 Serbia</option>
                <option value="+232">🇸🇱 +232 Sierra Leone</option>
                <option value="+421">🇸🇰 +421 Slovakia</option>
                <option value="+386">🇸🇮 +386 Slovenia</option>
                <option value="+677">🇸🇧 +677 Solomon Islands</option>
                <option value="+252">🇸🇴 +252 Somalia</option>
                <option value="+34">🇪🇸 +34 Spain</option>
                <option value="+94">🇱🇰 +94 Sri Lanka</option>
                <option value="+249">🇸🇩 +249 Sudan</option>
                <option value="+597">🇸🇷 +597 Suriname</option>
                <option value="+46">🇸🇪 +46 Sweden</option>
                <option value="+41">🇨🇭 +41 Switzerland</option>
                <option value="+963">🇸🇾 +963 Syria</option>
                <option value="+886">🇹🇼 +886 Taiwan</option>
                <option value="+992">🇹🇯 +992 Tajikistan</option>
                <option value="+255">🇹🇿 +255 Tanzania</option>
                <option value="+66">🇹🇭 +66 Thailand</option>
                <option value="+228">🇹🇬 +228 Togo</option>
                <option value="+676">🇹🇴 +676 Tonga</option>
                <option value="+1-868">🇹🇹 +1 Trinidad &amp; Tobago</option>
                <option value="+216">🇹🇳 +216 Tunisia</option>
                <option value="+90">🇹🇷 +90 Turkey</option>
                <option value="+993">🇹🇲 +993 Turkmenistan</option>
                <option value="+256">🇺🇬 +256 Uganda</option>
                <option value="+380">🇺🇦 +380 Ukraine</option>
                <option value="+598">🇺🇾 +598 Uruguay</option>
                <option value="+998">🇺🇿 +998 Uzbekistan</option>
                <option value="+678">🇻🇺 +678 Vanuatu</option>
                <option value="+58">🇻🇪 +58 Venezuela</option>
                <option value="+84">🇻🇳 +84 Vietnam</option>
                <option value="+967">🇾🇪 +967 Yemen</option>
                <option value="+260">🇿🇲 +260 Zambia</option>
                <option value="+263">🇿🇼 +263 Zimbabwe</option>
              </select>
              <input type="tel" id="cw-f-phone" placeholder="  7911 123456" />
            </div>
            <div class="cw-field-err" id="cw-err-contact">Please enter email or phone.</div>
          </div>
          <button id="cw-intake-submit">Continue →</button>
          <div class="cw-intake-trust">🔒 We never share your details</div>
        </div>

        <div id="cw-action">
          <h3 id="cw-action-greeting">What would you like to do?</h3>
          <p>Choose how you'd like to connect.</p>
          <button class="cw-action-btn" id="cw-btn-agent">
            <div class="cw-action-icon">💬</div>
            <div class="cw-action-text">
              <strong>Talk to a live agent</strong>
              <span>Chat now and get answers instantly</span>
            </div>
          </button>
          <a class="cw-action-btn" id="cw-btn-book" href="#" target="_blank" rel="noopener noreferrer">
            <div class="cw-action-icon">📅</div>
            <div class="cw-action-text">
              <strong>Book an appointment</strong>
              <span>Pick a time that works for you</span>
            </div>
          </a>
        </div>

        <div id="cw-msgs" role="log" aria-live="polite" style="display:none;">
          <div id="cw-typing">
            <div id="cw-typing-inner">
              <div class="cw-d"></div><div class="cw-d"></div><div class="cw-d"></div>
            </div>
          </div>
        </div>

        <div id="cw-chips" class="hidden" style="display:none!important;">
          <button class="cw-chip" data-msg="What kind of people do you work with?">👋 Who is this for?</button>
          <button class="cw-chip" data-msg="I feel stuck and don't know what to do">😔 I feel stuck</button>
          <button class="cw-chip" data-msg="I'm thinking about a career change">🔄 Career change</button>
          <button class="cw-chip" data-msg="How does coaching actually work?">💡 How it works</button>
          <button class="cw-chip" data-msg="I'd like to book a session">📅 Book a session</button>
        </div>

        <div id="cw-bar" style="display:none;">
          <textarea id="cw-input" rows="1" placeholder="Type a message…" maxlength="1000" aria-label="Message"></textarea>
          <button id="cw-send" disabled aria-label="Send">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M22 2L11 13" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>
            </svg>
          </button>
        </div>
        <div id="cw-foot">Powered by <a href="https://birdlabs.net" target="_blank">Bird Labs</a></div>
      </div>
    `;
    document.body.appendChild(root);
  }

  /* ─── Helpers ──────────────────────────────────────────────────── */
  function ts() { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }

  function renderText(t) {
    const d = document.createElement('div');
    d.appendChild(document.createTextNode(t));
    return d.innerHTML.replace(/\n/g, '<br>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function addMsg(role, text, hasMeetingLink) {
    const msgs   = document.getElementById('cw-msgs');
    const typing = document.getElementById('cw-typing');
    const row    = document.createElement('div');
    row.className = `cw-row ${role}`;

    let meetingHtml = '';
    if (hasMeetingLink && config.meetingLink) {
      meetingHtml = `<a class="cw-meeting-card" href="${config.meetingLink}" target="_blank" rel="noopener noreferrer">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        ${config.meetingLabel || 'Book a Free Discovery Call'}
      </a>`;
    }

    row.innerHTML = `
      ${role === 'bot' ? `<span class="cw-sender">${config.botPersona || 'Aria'}</span>` : ''}
      <span class="cw-bubble">${renderText(text)}</span>
      ${meetingHtml}
      <span class="cw-time">${ts()}</span>
    `;
    msgs.insertBefore(row, typing);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function showTyping(v) {
    const t = document.getElementById('cw-typing');
    t.classList.toggle('show', v);
    if (v) document.getElementById('cw-msgs').scrollTop = 9999;
  }

  /* ─── API ──────────────────────────────────────────────────────── */
  async function sendMsg(text) {
    const input = document.getElementById('cw-input');
    const btn   = document.getElementById('cw-send');
    btn.disabled = true; input.disabled = true;

    addMsg('user', text);
    document.getElementById('cw-chips').classList.add('hidden');
    showTyping(true);

    try {
      const res  = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, sessionId: SESSION, lead: leadData })
      });
      const data = await res.json();
      showTyping(false);
      addMsg('bot', data.reply || "Sorry, something went wrong.", data.hasMeetingLink);

      if (!document.getElementById('cw-panel').classList.contains('open')) {
        const b = document.getElementById('cw-badge');
        b.textContent = '1'; b.classList.add('show');
      }
    } catch {
      showTyping(false);
      addMsg('bot', "I'm having trouble connecting right now. Please try again!");
    }

    input.disabled = false; btn.disabled = false; input.focus();
  }

  /* ─── Events ───────────────────────────────────────────────────── */
  function wire() {
    const fab   = document.getElementById('cw-fab');
    const panel = document.getElementById('cw-panel');
    const input = document.getElementById('cw-input');
    const btn   = document.getElementById('cw-send');
    const badge = document.getElementById('cw-badge');

    fab.addEventListener('click', () => {
      const open = panel.classList.toggle('open');
      fab.classList.toggle('open', open);
      badge.classList.remove('show');
      if (open) { document.getElementById('cw-msgs').scrollTop = 9999; input.focus(); }
    });

    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 90) + 'px';
      btn.disabled = !input.value.trim();
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const t = input.value.trim();
        if (t && !btn.disabled) { input.value = ''; input.style.height = 'auto'; btn.disabled = true; sendMsg(t); }
      }
    });
    btn.addEventListener('click', () => {
      const t = input.value.trim();
      if (t) { input.value = ''; input.style.height = 'auto'; btn.disabled = true; sendMsg(t); }
    });

    document.querySelectorAll('.cw-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const msg = chip.getAttribute('data-msg');
        if (msg) sendMsg(msg);
      });
    });

    // Intake form
    function cwShowError(id, show) {
      document.getElementById(id).style.display = show ? 'block' : 'none';
    }

    document.getElementById('cw-intake-submit').addEventListener('click', () => {
      const name    = document.getElementById('cw-f-name').value.trim();
      const country = document.getElementById('cw-f-country').value;
      const email   = document.getElementById('cw-f-email').value.trim();
      const phone   = document.getElementById('cw-f-phone').value.trim();
      const dial    = document.getElementById('cw-f-dial').value;

      let valid = true;
      cwShowError('cw-err-name',    false);
      cwShowError('cw-err-country', false);
      cwShowError('cw-err-contact', false);

      if (!name)    { cwShowError('cw-err-name',    true); valid = false; }
      if (!country) { cwShowError('cw-err-country', true); valid = false; }
      if (!email && !phone) { cwShowError('cw-err-contact', true); valid = false; }
      if (!valid) return;

      leadData = { name, country, email, phone: phone ? dial + ' ' + phone : '' };

      fetch(BASE_URL + '/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead: leadData })
      }).catch(() => {});

      document.getElementById('cw-intake').style.display = 'none';
      const ac = document.getElementById('cw-action');
      ac.style.display = 'flex';
      document.getElementById('cw-action-greeting').textContent =
        `Hi ${name.split(' ')[0]}, what would you like to do?`;
    });

    document.getElementById('cw-btn-agent').addEventListener('click', () => {
      document.getElementById('cw-action').style.display  = 'none';
      document.getElementById('cw-msgs').style.display    = 'flex';
      document.getElementById('cw-bar').style.display     = 'flex';
      document.getElementById('cw-chips').style.removeProperty('display');
      document.getElementById('cw-chips').classList.remove('hidden');

      showTyping(true);
      setTimeout(() => {
        showTyping(false);
        const first = leadData.name ? leadData.name.split(' ')[0] : 'there';
        const greetings = [
          `Hi ${first}! 👋 Really glad you're here. What's been on your mind lately?`,
          `Hey ${first}, no pressure at all — just tell me a bit about what's going on for you.`,
        ];
        addMsg('bot', greetings[Math.floor(Math.random() * greetings.length)]);
        document.getElementById('cw-input').focus();
      }, 800);
    });
  }

  /* ─── Init ─────────────────────────────────────────────────────── */
  async function init() {
    build(); wire();

    try {
      const res = await fetch(BASE_URL + '/api/config');
      config = await res.json();
      document.getElementById('cw-head-name').textContent = config.botPersona || 'Aria';
      document.getElementById('cw-sub').textContent       = `Assistant to ${config.coachName}`;
      document.getElementById('cw-book-btn').href         = config.meetingLink || '#';
      document.getElementById('cw-btn-book').href         = config.meetingLink || '#';
    } catch {}

    setTimeout(() => {
      if (!document.getElementById('cw-panel').classList.contains('open')) {
        const b = document.getElementById('cw-badge');
        b.textContent = '1'; b.classList.add('show');
      }
    }, 4000);
  }

  document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', init)
    : init();
})();
