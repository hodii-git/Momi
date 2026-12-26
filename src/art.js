// Artwork copied from the original HTML
    export const CREW_GRID = [
      { id: 'refereeBear', name: 'Coach Bear', rarity: 'Epic', unlocked: true },
      { id: 'peacock', name: 'Pip Peacock', rarity: 'Rare', unlocked: true },
      { id: 'octopus', name: 'Ollie Octo', rarity: 'Rare', unlocked: true },
      { id: 'panda', name: 'Alex Panda', rarity: 'Epic', unlocked: true },
      { id: 'sloth', name: 'Barnaby Bear', rarity: 'Common', unlocked: true },
      { id: 'polarBear', name: 'Frosty Polar', rarity: 'Rare', unlocked: true },
      { id: 'monkey', name: 'Milo Monkey', rarity: 'Common', unlocked: true },
      { id: 'fox', name: 'Foxy Fern', rarity: 'Rare', unlocked: true },
      { id: 'locked', name: 'Secret Friend', rarity: 'Secret', unlocked: false },
    ];

    export const CHAR_REACTIONS = {
      mamaMomi: ['✨', '😎', '💖', '👋'],
      togetherDuo: ['🤝', '🎉', '💪', '✨'],
      refereeBear: ['🧢', '👍', '🔥', '⏱️'],
      panda: ['👑', '🐼', '✨', '🎯'],
      peacock: ['🦚', '💎', '✨', '🌟'],
      octopus: ['🐙', '💖', '🎈', '✨'],
      sloth: ['😌', '☕', '🌿', '💤'],
      polarBear: ['❄️', '💜', '✨', '😊'],
      monkey: ['🐵', '🍌', '🎉', '🙌'],
      fox: ['🦊', '🔥', '⚡', '✨'],
      locked: ['🔒', '🌟', '❓'],
    };

    export function getCharInnerSVG(type, id, opts = {}) {
      if (type === 'mamaMomi') {
        const showPhone = opts.showPhone !== false;
        return `
        <svg viewBox="0 0 220 220" class="w-full h-full drop-shadow-[0_12px_18px_rgba(20,33,61,0.12)]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="wool_${id}" cx="42%" cy="28%" r="68%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="58%" stop-color="#FAF0E8"/>
              <stop offset="100%" stop-color="#DFC4B4"/>
            </radialGradient>
            <linearGradient id="robe_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FFD1E0"/>
              <stop offset="48%" stop-color="#FF9EB5"/>
              <stop offset="100%" stop-color="#EC4899"/>
            </linearGradient>
            <linearGradient id="robeLapel_${id}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFE8F0"/>
              <stop offset="100%" stop-color="#FBCFE8"/>
            </linearGradient>
            <linearGradient id="sh_${id}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFB168"/>
              <stop offset="52%" stop-color="#FF7A33"/>
              <stop offset="100%" stop-color="#EA580C"/>
            </linearGradient>
            <linearGradient id="curler_${id}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FB7185"/>
              <stop offset="100%" stop-color="#BE185D"/>
            </linearGradient>
            <radialGradient id="shadow_${id}" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="rgba(20,33,61,0.18)"/>
              <stop offset="100%" stop-color="rgba(20,33,61,0)"/>
            </radialGradient>
          </defs>
          ${opts.cloudHalo ? `<ellipse cx="110" cy="148" rx="94" ry="50" fill="#D4F4FA" opacity="0.88"/>
          <circle cx="52" cy="120" r="34" fill="#E6F8FC" opacity="0.92"/>
          <circle cx="168" cy="126" r="30" fill="#D9F5FB" opacity="0.88"/>` : ''}
          <!-- Ground contact shadow -->
          <ellipse cx="110" cy="208" rx="56" ry="9" fill="url(#shadow_${id})"/>
          <!-- Cozy Plush Pink Bathrobe -->
          <path d="M48,210 C48,160 70,136 110,136 C150,136 172,160 172,210 Z" fill="url(#robe_${id})"/>
          <!-- Robe inner fold & shading -->
          <path d="M74,142 Q110,196 146,142 L134,210 L86,210 Z" fill="url(#robeLapel_${id})"/>
          <path d="M68,142 Q88,164 110,184 Q90,190 66,168 Z" fill="#FFB3C9"/>
          <path d="M152,142 Q132,164 110,184 Q130,190 154,168 Z" fill="#FFB3C9"/>
          <path d="M88,184 Q110,194 132,184" fill="none" stroke="#DB2777" stroke-width="2" opacity="0.28"/>
          <!-- Fluffy Wool Neck & Ears -->
          <ellipse cx="110" cy="142" rx="36" ry="21" fill="url(#wool_${id})"/>
          <ellipse cx="62" cy="84" rx="15" ry="24" transform="rotate(-24 62 84)" fill="url(#wool_${id})"/>
          <ellipse cx="63" cy="86" rx="7.5" ry="13" transform="rotate(-24 63 86)" fill="#F9A8C2"/>
          <ellipse cx="158" cy="84" rx="15" ry="24" transform="rotate(24 158 84)" fill="url(#wool_${id})"/>
          <ellipse cx="157" cy="86" rx="7.5" ry="13" transform="rotate(24 157 86)" fill="#F9A8C2"/>
          <!-- Layered Fluffy Head Tufts -->
          <circle cx="110" cy="100" r="46" fill="url(#wool_${id})"/>
          <circle cx="74" cy="96" r="23" fill="url(#wool_${id})"/>
          <circle cx="146" cy="96" r="23" fill="url(#wool_${id})"/>
          <circle cx="84" cy="126" r="20" fill="url(#wool_${id})"/>
          <circle cx="136" cy="126" r="20" fill="url(#wool_${id})"/>
          <circle cx="110" cy="58" r="27" fill="url(#wool_${id})"/>
          <circle cx="85" cy="65" r="19" fill="url(#wool_${id})"/>
          <circle cx="135" cy="65" r="19" fill="url(#wool_${id})"/>
          <!-- Soft rim highlight -->
          <path d="M78,56 Q110,36 142,56" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
          <!-- Detailed 3D Pink Hair Curlers -->
          <g>
            <rect x="62" y="40" width="23" height="17" rx="7" transform="rotate(-28 74 48)" fill="url(#curler_${id})"/>
            <ellipse cx="66" cy="53" rx="5" ry="7" transform="rotate(-28 66 53)" fill="#FBCFE8"/>
            <line x1="70" y1="42" x2="77" y2="54" stroke="#FFFFFF" stroke-width="1.5" opacity="0.45"/>
          </g>
          <g>
            <rect x="98" y="26" width="24" height="18" rx="7.5" fill="url(#curler_${id})"/>
            <ellipse cx="110" cy="34" rx="8.5" ry="3.5" fill="#FECDD3" opacity="0.75"/>
          </g>
          <g>
            <rect x="135" y="40" width="23" height="17" rx="7" transform="rotate(28 146 48)" fill="url(#curler_${id})"/>
            <ellipse cx="154" cy="53" rx="5" ry="7" transform="rotate(28 154 53)" fill="#FBCFE8"/>
            <line x1="150" y1="42" x2="143" y2="54" stroke="#FFFFFF" stroke-width="1.5" opacity="0.45"/>
          </g>
          <!-- Snout & Cheeks -->
          <ellipse cx="110" cy="121" rx="22" ry="16" fill="#FDECE0"/>
          <ellipse cx="110" cy="113" rx="6.8" ry="4.6" fill="#3B2A28"/>
          <ellipse cx="108" cy="111.5" rx="2" ry="1.2" fill="#FFFFFF" opacity="0.55"/>
          <path d="M103,121 Q110,128 117,121" fill="none" stroke="#3B2A28" stroke-width="2.6" stroke-linecap="round"/>
          <ellipse cx="82" cy="118" rx="8.5" ry="4.8" fill="#FFA6B8" opacity="0.6"/>
          <ellipse cx="138" cy="118" rx="8.5" ry="4.8" fill="#FFA6B8" opacity="0.6"/>
          <!-- Glowing Reflective Orange Sunglasses -->
          <rect x="69" y="85" width="36" height="23" rx="7.5" fill="url(#sh_${id})" stroke="#C2410C" stroke-width="2.4"/>
          <rect x="115" y="85" width="36" height="23" rx="7.5" fill="url(#sh_${id})" stroke="#C2410C" stroke-width="2.4"/>
          <path d="M105,94 L115,94" stroke="#C2410C" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M75,89 L89,89 L80,104 L73,104 Z" fill="#FFFFFF" opacity="0.55"/>
          <path d="M121,89 L135,89 L126,104 L119,104 Z" fill="#FFFFFF" opacity="0.55"/>
          ${showPhone ? `
          <g class="anim-float" transform-origin="166 158">
            <g transform="rotate(14 166 158)">
              <rect x="150" y="131" width="33" height="56" rx="8" fill="#0F172A"/>
              <rect x="153" y="135" width="27" height="48" rx="5.5" fill="#00B8B8"/>
              <path d="M156,142 L176,142 L156,166 Z" fill="#FFFFFF" opacity="0.22"/>
              <circle cx="166.5" cy="150" r="5" fill="#FFFFFF" opacity="0.4"/>
            </g>
          </g>
          <ellipse cx="152" cy="166" rx="11.5" ry="9.5" fill="url(#wool_${id})"/>` : ''}
        </svg>`;
      }

      if (type === 'togetherDuo') {
        return `
        <svg viewBox="0 0 240 160" class="w-full h-full drop-shadow-[0_10px_14px_rgba(20,33,61,0.1)]" xmlns="http://www.w3.org/2000/svg">
          <g transform="translate(-10,8) scale(0.72)">
            ${getCharInnerSVG('mamaMomi', id + 'a', { showPhone: false })}
          </g>
          <g transform="translate(88,12) scale(0.68)">
            <ellipse cx="110" cy="206" rx="48" ry="8" fill="rgba(20,33,61,0.14)"/>
            <path d="M52,212 C52,162 72,140 110,140 C148,140 168,162 168,212 Z" fill="#FF9EB5"/>
            <circle cx="110" cy="100" r="46" fill="#FCE7F3"/>
            <circle cx="76" cy="96" r="22" fill="#FCE7F3"/>
            <circle cx="144" cy="96" r="22" fill="#FCE7F3"/>
            <circle cx="110" cy="60" r="26" fill="#FCE7F3"/>
            <ellipse cx="110" cy="120" rx="22" ry="16" fill="#FDECF5"/>
            <ellipse cx="110" cy="113" rx="6" ry="4" fill="#3B2A28"/>
            <path d="M103,121 Q110,127 117,121" fill="none" stroke="#3B2A28" stroke-width="2.5" stroke-linecap="round"/>
            <rect x="70" y="86" width="35" height="22" rx="8" fill="#1E293B"/>
            <rect x="115" y="86" width="35" height="22" rx="8" fill="#1E293B"/>
            <path d="M105,94 L115,94" stroke="#1E293B" stroke-width="3.5"/>
            <path d="M77,91 L87,91 L80,103 L74,103 Z" fill="#FFFFFF" opacity="0.34"/>
            <path d="M122,91 L132,91 L125,103 L119,103 Z" fill="#FFFFFF" opacity="0.34"/>
          </g>
        </svg>`;
      }

      if (type === 'refereeBear') {
        return `
        <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_10px_14px_rgba(20,33,61,0.12)]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="b_${id}" cx="38%" cy="28%" r="72%">
              <stop offset="0%" stop-color="#FBB06C"/>
              <stop offset="65%" stop-color="#E07B39"/>
              <stop offset="100%" stop-color="#A84A18"/>
            </radialGradient>
            <linearGradient id="h_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FFB8CC"/>
              <stop offset="100%" stop-color="#DB2777"/>
            </linearGradient>
            <linearGradient id="cap_${id}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#22C55E"/>
              <stop offset="100%" stop-color="#15803D"/>
            </linearGradient>
          </defs>
          <ellipse cx="100" cy="192" rx="54" ry="8" fill="rgba(20,33,61,0.15)"/>
          <path d="M40,194 C40,146 64,124 100,124 C136,124 160,146 160,194 Z" fill="url(#h_${id})"/>
          <path d="M76,128 L100,158 L124,128" fill="#FFE4EE" opacity="0.72"/>
          <line x1="90" y1="146" x2="90" y2="176" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
          <line x1="110" y1="146" x2="110" y2="176" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
          <circle cx="58" cy="64" r="18" fill="url(#b_${id})"/><circle cx="58" cy="64" r="9" fill="#FFD1A9"/>
          <circle cx="142" cy="64" r="18" fill="url(#b_${id})"/><circle cx="142" cy="64" r="9" fill="#FFD1A9"/>
          <ellipse cx="100" cy="96" rx="48" ry="44" fill="url(#b_${id})"/>
          <path d="M54,76 C54,42 146,42 146,76 Z" fill="url(#cap_${id})"/>
          <path d="M48,74 Q100,58 156,74 Q146,84 100,80 Q58,84 48,74 Z" fill="#14532D"/>
          <circle cx="100" cy="48" r="5" fill="#4ADE80"/>
          <ellipse cx="100" cy="108" rx="22" ry="16" fill="#FDE6CC"/>
          <circle cx="82" cy="91" r="5" fill="#1E293B"/><circle cx="83.6" cy="89.4" r="1.8" fill="#FFFFFF"/>
          <circle cx="118" cy="91" r="5" fill="#1E293B"/><circle cx="119.6" cy="89.4" r="1.8" fill="#FFFFFF"/>
          <ellipse cx="100" cy="102" rx="7" ry="4.5" fill="#3B2314"/>
          <ellipse cx="98" cy="100.8" rx="2" ry="1.1" fill="#FFFFFF" opacity="0.45"/>
          <path d="M92,112 Q100,119 108,112" fill="none" stroke="#3B2314" stroke-width="2.6" stroke-linecap="round"/>
          <ellipse cx="70" cy="106" rx="7.5" ry="4.2" fill="#F472B6" opacity="0.45"/>
          <ellipse cx="130" cy="106" rx="7.5" ry="4.2" fill="#F472B6" opacity="0.45"/>
        </svg>`;
      }

      if (type === 'panda') {
        return `
        <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_10px_14px_rgba(20,33,61,0.12)]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="pf_${id}" cx="45%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="100%" stop-color="#E2E8F0"/>
            </radialGradient>
          </defs>
          <ellipse cx="100" cy="192" rx="48" ry="7" fill="rgba(20,33,61,0.14)"/>
          <path d="M46,194 C46,148 70,130 100,130 C130,130 154,148 154,194 Z" fill="#1E293B"/>
          <ellipse cx="100" cy="174" rx="32" ry="30" fill="#F8FAFC"/>
          <circle cx="58" cy="60" r="20" fill="#1E293B"/>
          <circle cx="142" cy="60" r="20" fill="#1E293B"/>
          <ellipse cx="100" cy="98" rx="52" ry="46" fill="url(#pf_${id})" stroke="#E2E8F0" stroke-width="2"/>
          ${opts.crown ? `<g transform="translate(68,16)">
            <path d="M6,38 L0,10 L20,24 L32,4 L44,24 L64,10 L58,38 Z" fill="#FFC83D" stroke="#D97706" stroke-width="2" stroke-linejoin="round"/>
            <circle cx="32" cy="28" r="4" fill="#EF4444"/>
          </g>` : ''}
          <ellipse cx="76" cy="96" rx="16" ry="13" transform="rotate(-14 76 96)" fill="#1E293B"/>
          <ellipse cx="124" cy="96" rx="16" ry="13" transform="rotate(14 124 96)" fill="#1E293B"/>
          <circle cx="78" cy="95" r="5.2" fill="#FFFFFF"/><circle cx="79" cy="95" r="2.8" fill="#0F172A"/><circle cx="77" cy="93" r="1.2" fill="#FFFFFF"/>
          <circle cx="122" cy="95" r="5.2" fill="#FFFFFF"/><circle cx="121" cy="95" r="2.8" fill="#0F172A"/><circle cx="120" cy="93" r="1.2" fill="#FFFFFF"/>
          <ellipse cx="100" cy="112" rx="7.5" ry="5" fill="#0F172A"/>
          <path d="M90,120 Q100,128 110,120" fill="none" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round"/>
          <ellipse cx="64" cy="115" rx="7.5" ry="4.2" fill="#F9A8D4" opacity="0.65"/>
          <ellipse cx="136" cy="115" rx="7.5" ry="4.2" fill="#F9A8D4" opacity="0.65"/>
        </svg>`;
      }

      if (type === 'peacock') {
        return `
        <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_10px_14px_rgba(20,33,61,0.12)]" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="52" cy="98" rx="16" ry="38" transform="rotate(-48 52 98)" fill="#0D9488"/>
          <ellipse cx="72" cy="70" rx="16" ry="40" transform="rotate(-24 72 70)" fill="#10B981"/>
          <ellipse cx="100" cy="58" rx="16" ry="40" fill="#14B8A6"/>
          <ellipse cx="128" cy="70" rx="16" ry="40" transform="rotate(24 128 70)" fill="#0EA5E9"/>
          <ellipse cx="148" cy="98" rx="16" ry="38" transform="rotate(48 148 98)" fill="#0284C7"/>
          <circle cx="46" cy="84" r="6" fill="#FBBF24"/><circle cx="46" cy="84" r="3" fill="#1D4ED8"/>
          <circle cx="68" cy="54" r="6" fill="#FBBF24"/><circle cx="68" cy="54" r="3" fill="#1D4ED8"/>
          <circle cx="100" cy="40" r="6" fill="#FBBF24"/><circle cx="100" cy="40" r="3" fill="#1D4ED8"/>
          <circle cx="132" cy="54" r="6" fill="#FBBF24"/><circle cx="132" cy="54" r="3" fill="#1D4ED8"/>
          <circle cx="154" cy="84" r="6" fill="#FBBF24"/><circle cx="154" cy="84" r="3" fill="#1D4ED8"/>
          <ellipse cx="100" cy="148" rx="34" ry="38" fill="#0284C7"/>
          <ellipse cx="100" cy="154" rx="22" ry="26" fill="#38BDF8" opacity="0.5"/>
          <circle cx="100" cy="100" r="24" fill="#0369A1"/>
          <circle cx="92" cy="98" r="4.2" fill="#FFFFFF"/><circle cx="92" cy="98" r="2" fill="#0F172A"/>
          <circle cx="108" cy="98" r="4.2" fill="#FFFFFF"/><circle cx="108" cy="98" r="2" fill="#0F172A"/>
          <polygon points="94,104 106,104 100,115" fill="#FFB800"/>
        </svg>`;
      }

      if (type === 'octopus') {
        return `
        <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_10px_14px_rgba(236,72,153,0.22)]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="oc_${id}" cx="38%" cy="28%" r="72%">
              <stop offset="0%" stop-color="#F9A8D4"/>
              <stop offset="55%" stop-color="#F472B6"/>
              <stop offset="100%" stop-color="#DB2777"/>
            </radialGradient>
          </defs>
          <path d="M56,144 Q42,168 58,180 Q74,168 78,148" fill="#F472B6"/>
          <path d="M78,150 Q72,184 90,186 Q100,170 98,150" fill="#EC4899"/>
          <path d="M102,150 Q100,184 118,186 Q128,170 122,148" fill="#EC4899"/>
          <path d="M124,144 Q142,180 156,168 Q160,154 140,136" fill="#F472B6"/>
          <circle cx="100" cy="100" r="52" fill="url(#oc_${id})"/>
          <ellipse cx="78" cy="76" rx="14" ry="8" transform="rotate(-24 78 76)" fill="#FFFFFF" opacity="0.42"/>
          <circle cx="80" cy="104" r="7.2" fill="#1E293B"/><circle cx="82" cy="101.2" r="2.4" fill="#FFFFFF"/>
          <circle cx="120" cy="104" r="7.2" fill="#1E293B"/><circle cx="122" cy="101.2" r="2.4" fill="#FFFFFF"/>
          <path d="M88,118 Q100,130 112,118" fill="none" stroke="#831843" stroke-width="3" stroke-linecap="round"/>
        </svg>`;
      }

      if (type === 'sloth') {
        return `
        <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_10px_14px_rgba(20,33,61,0.12)]" xmlns="http://www.w3.org/2000/svg">
          <circle cx="58" cy="64" r="19" fill="#8D5B4C"/><circle cx="58" cy="64" r="10" fill="#D7B29D"/>
          <circle cx="142" cy="64" r="19" fill="#8D5B4C"/><circle cx="142" cy="64" r="10" fill="#D7B29D"/>
          <path d="M46,196 C46,152 68,132 100,132 C132,132 154,152 154,196 Z" fill="#8D5B4C"/>
          <ellipse cx="100" cy="100" rx="50" ry="44" fill="#9C6B5B"/>
          <ellipse cx="100" cy="112" rx="34" ry="24" fill="#E8CFC0"/>
          <ellipse cx="78" cy="96" rx="12" ry="9" fill="#6D4438"/>
          <ellipse cx="122" cy="96" rx="12" ry="9" fill="#6D4438"/>
          <circle cx="79" cy="96" r="4.2" fill="#1E293B"/><circle cx="80" cy="94.5" r="1.3" fill="#FFFFFF"/>
          <circle cx="121" cy="96" r="4.2" fill="#1E293B"/><circle cx="122" cy="94.5" r="1.3" fill="#FFFFFF"/>
          <ellipse cx="100" cy="108" rx="7" ry="4.5" fill="#3B2314"/>
          <path d="M92,118 Q100,124 108,118" fill="none" stroke="#3B2314" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`;
      }

      if (type === 'polarBear') {
        return `
        <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_10px_14px_rgba(20,33,61,0.1)]" xmlns="http://www.w3.org/2000/svg">
          <circle cx="58" cy="66" r="18" fill="#E2EEF5"/><circle cx="142" cy="66" r="18" fill="#E2EEF5"/>
          <path d="M46,196 C46,152 68,132 100,132 C132,132 154,152 154,196 Z" fill="#F1F8FC"/>
          <ellipse cx="100" cy="102" rx="48" ry="42" fill="#FFFFFF" stroke="#DCEBF3" stroke-width="2"/>
          <path d="M54,82 C54,36 146,36 146,82 Z" fill="#8B5CF6"/>
          <rect x="52" y="74" width="96" height="16" rx="8" fill="#7C3AED"/>
          <circle cx="100" cy="36" r="10" fill="#A78BFA"/>
          <circle cx="80" cy="102" r="5" fill="#0F172A"/><circle cx="81.2" cy="100.5" r="1.5" fill="#FFFFFF"/>
          <circle cx="120" cy="102" r="5" fill="#0F172A"/><circle cx="121.2" cy="100.5" r="1.5" fill="#FFFFFF"/>
          <ellipse cx="100" cy="114" rx="7" ry="4.5" fill="#334155"/>
          <path d="M92,122 Q100,128 108,122" fill="none" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`;
      }

      if (type === 'monkey') {
        return `
        <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_10px_14px_rgba(20,33,61,0.12)]" xmlns="http://www.w3.org/2000/svg">
          <circle cx="48" cy="98" r="20" fill="#B4764B"/><circle cx="48" cy="98" r="11" fill="#F5D3B3"/>
          <circle cx="152" cy="98" r="20" fill="#B4764B"/><circle cx="152" cy="98" r="11" fill="#F5D3B3"/>
          <path d="M50,196 C50,152 72,132 100,132 C128,132 150,152 150,196 Z" fill="#9C6038"/>
          <ellipse cx="100" cy="98" rx="48" ry="44" fill="#B4764B"/>
          <ellipse cx="100" cy="110" rx="34" ry="26" fill="#F5D3B3"/>
          <circle cx="82" cy="94" r="5" fill="#1E293B"/><circle cx="83.2" cy="92.5" r="1.5" fill="#FFFFFF"/>
          <circle cx="118" cy="94" r="5" fill="#1E293B"/><circle cx="119.2" cy="92.5" r="1.5" fill="#FFFFFF"/>
          <path d="M88,114 Q100,126 112,114" fill="none" stroke="#5C3317" stroke-width="2.6" stroke-linecap="round"/>
        </svg>`;
      }

      if (type === 'fox') {
        return `
        <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_10px_14px_rgba(234,88,12,0.18)]" xmlns="http://www.w3.org/2000/svg">
          <polygon points="48,90 60,30 96,68" fill="#F97316"/><polygon points="58,82 64,46 84,68" fill="#FFFFFF"/>
          <polygon points="152,90 140,30 104,68" fill="#F97316"/><polygon points="142,82 136,46 116,68" fill="#FFFFFF"/>
          <path d="M48,196 C48,152 70,132 100,132 C130,132 152,152 152,196 Z" fill="#EA580C"/>
          <ellipse cx="100" cy="102" rx="48" ry="40" fill="#F97316"/>
          <path d="M56,108 Q100,148 144,108 Q132,140 100,142 Q68,140 56,108 Z" fill="#FFFFFF"/>
          <circle cx="80" cy="96" r="5" fill="#1E293B"/><circle cx="81.2" cy="94.5" r="1.5" fill="#FFFFFF"/>
          <circle cx="120" cy="96" r="5" fill="#1E293B"/><circle cx="121.2" cy="94.5" r="1.5" fill="#FFFFFF"/>
          <ellipse cx="100" cy="112" rx="6.5" ry="4.5" fill="#1E293B"/>
        </svg>`;
      }

      return `
        <svg viewBox="0 0 200 200" class="w-full h-full opacity-90" xmlns="http://www.w3.org/2000/svg">
          <circle cx="100" cy="76" r="32" fill="#94A3B8"/>
          <path d="M46,184 C46,136 68,116 100,116 C132,116 154,136 154,184 Z" fill="#94A3B8"/>
          <g transform="translate(74,98)">
            <rect x="0" y="18" width="52" height="38" rx="10" fill="#334155"/>
            <path d="M12,18 V12 a14,14 0 0 1 28,0 v6" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>
            <circle cx="26" cy="36" r="5" fill="#E2E8F0"/>
          </g>
        </svg>`;
    }


export const charXml = (type, opts = {}) => getCharInnerSVG(type, type + (opts.cloudHalo ? 'h' : ''), opts).trim();
