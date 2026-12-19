import { DRESSUP_CATALOG } from '../data/gameContent.js';

function findColor(list, id, fallback) {
  return list.find((item) => item.id === id)?.color || fallback;
}

function renderBackground(bgId) {
  switch (bgId) {
    case 'starry':
      return `
        <defs>
          <linearGradient id="bgGrad_starry" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2D2B55"/>
            <stop offset="100%" stop-color="#7E6BC4"/>
          </linearGradient>
        </defs>
        <rect width="260" height="320" rx="22" fill="url(#bgGrad_starry)"/>
        <circle cx="44" cy="45" r="18" fill="#FFF3B0"/>
        <circle cx="52" cy="40" r="16" fill="#2D2B55"/>
        <circle cx="195" cy="42" r="2.5" fill="#FFF"/>
        <circle cx="220" cy="70" r="2" fill="#FFF"/>
        <circle cx="95" cy="28" r="2" fill="#FFF"/>
        <circle cx="155" cy="58" r="3" fill="#FFE680"/>
        <path d="M0 265 Q130 245 260 265 L260 320 L0 320 Z" fill="#463E7A"/>
      `;
    case 'cafe':
      return `
        <rect width="260" height="320" rx="22" fill="#FFF1E0"/>
        <rect x="20" y="26" width="84" height="62" rx="10" fill="#D4ECFF" stroke="#C59B76" stroke-width="5"/>
        <line x1="62" y1="26" x2="62" y2="88" stroke="#C59B76" stroke-width="3"/>
        <circle cx="190" cy="36" r="16" fill="#FFD166" opacity="0.5"/>
        <path d="M0 258 L260 258 L260 320 L0 320 Z" fill="#E6C3A5"/>
      `;
    case 'sunset':
      return `
        <defs>
          <linearGradient id="bgGrad_sun" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FF9E80"/>
            <stop offset="60%" stop-color="#FFD194"/>
            <stop offset="100%" stop-color="#8FD3F4"/>
          </linearGradient>
        </defs>
        <rect width="260" height="320" rx="22" fill="url(#bgGrad_sun)"/>
        <circle cx="130" cy="175" r="46" fill="#FFF5C0" opacity="0.85"/>
        <path d="M0 255 Q130 240 260 255 L260 320 L0 320 Z" fill="#63B4D1"/>
      `;
    case 'bedroom':
      return `
        <rect width="260" height="320" rx="22" fill="#FFEBF2"/>
        <circle cx="46" cy="48" r="16" fill="#FFD4E3"/>
        <circle cx="215" cy="54" r="22" fill="#FFF3C4"/>
        <rect x="0" y="255" width="260" height="65" fill="#FFD3E2"/>
        <path d="M22 255 Q130 242 238 255" stroke="#FF9BB8" stroke-width="4" fill="none"/>
      `;
    case 'neon':
      return `
        <rect width="260" height="320" rx="22" fill="#1D1836"/>
        <circle cx="65" cy="70" r="42" fill="#FF4D94" opacity="0.24"/>
        <circle cx="198" cy="84" r="48" fill="#3BE8FF" opacity="0.22"/>
        <rect x="18" y="24" width="60" height="14" rx="7" fill="#FF5CA8" opacity="0.7"/>
        <rect x="175" y="34" width="65" height="14" rx="7" fill="#4DF0FF" opacity="0.7"/>
        <rect x="0" y="260" width="260" height="60" fill="#2A214A"/>
      `;
    case 'sakura':
    default:
      return `
        <defs>
          <linearGradient id="bgGrad_sakura" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFE4EE"/>
            <stop offset="100%" stop-color="#FFF9FC"/>
          </linearGradient>
        </defs>
        <rect width="260" height="320" rx="22" fill="url(#bgGrad_sakura)"/>
        <circle cx="42" cy="44" r="28" fill="#FFC2D6" opacity="0.65"/>
        <circle cx="222" cy="58" r="22" fill="#FFD5E4" opacity="0.75"/>
        <ellipse cx="75" cy="60" rx="5" ry="3" fill="#FF8FB1" transform="rotate(25 75 60)"/>
        <ellipse cx="195" cy="110" rx="5" ry="3" fill="#FF8FB1" transform="rotate(-20 195 110)"/>
        <path d="M0 262 Q130 246 260 262 L260 320 L0 320 Z" fill="#FFE0EB"/>
      `;
  }
}

function renderBackHair(hair, hc) {
  switch (hair) {
    case 'long_straight':
      return `<path d="M72 86 Q64 165 68 232 L192 232 Q196 165 188 86 Z" fill="${hc}"/>`;
    case 'wavy_long':
      return `<path d="M68 88 Q54 135 66 175 Q52 210 68 236 L192 236 Q208 210 194 175 Q206 135 192 88 Z" fill="${hc}"/>`;
    case 'twin_tails':
      return `
        <path d="M74 96 Q44 128 48 202 Q66 206 76 170 Z" fill="${hc}"/>
        <path d="M186 96 Q216 128 212 202 Q194 206 184 170 Z" fill="${hc}"/>
        <circle cx="72" cy="96" r="7" fill="#FF7A9E"/>
        <circle cx="188" cy="96" r="7" fill="#FF7A9E"/>
      `;
    case 'high_ponytail':
      return `<path d="M155 46 Q214 58 204 162 Q180 154 172 95 Z" fill="${hc}"/>
              <circle cx="164" cy="54" r="7" fill="#FF7A9E"/>`;
    case 'buns':
      return `
        <circle cx="76" cy="56" r="21" fill="${hc}"/>
        <circle cx="184" cy="56" r="21" fill="${hc}"/>
        <circle cx="76" cy="56" r="21" fill="none" stroke="#FF9BB8" stroke-width="3" stroke-dasharray="6 4"/>
        <circle cx="184" cy="56" r="21" fill="none" stroke="#FF9BB8" stroke-width="3" stroke-dasharray="6 4"/>
      `;
    case 'bob':
      return `<path d="M72 86 Q66 138 78 164 L182 164 Q194 138 188 86 Z" fill="${hc}"/>`;
    case 'wolf_cut':
      return `<path d="M72 88 Q62 142 74 172 L186 172 Q198 142 188 88 Z" fill="${hc}"/>`;
    case 'short_fluffy':
    default:
      return `<path d="M76 86 Q74 128 84 142 L176 142 Q186 128 184 86 Z" fill="${hc}"/>`;
  }
}

function renderFrontHair(hair, hc) {
  const crown = `<path d="M74 106 Q74 44 130 44 Q186 44 186 106 Q172 82 152 92 Q132 76 112 92 Q90 80 74 106 Z" fill="${hc}"/>`;
  if (hair === 'wolf_cut' || hair === 'short_fluffy') {
    return `
      <path d="M73 108 Q74 42 130 42 Q186 42 187 108 Q170 78 148 96 Q130 74 112 98 Q92 78 73 108 Z" fill="${hc}"/>
      <path d="M96 68 Q112 62 126 68" stroke="rgba(255,255,255,0.22)" stroke-width="3" stroke-linecap="round" fill="none"/>
    `;
  }
  return `
    ${crown}
    <path d="M96 65 Q128 58 158 65" stroke="rgba(255,255,255,0.22)" stroke-width="3" stroke-linecap="round" fill="none"/>
  `;
}

function renderExpression(expr) {
  const cheeks = `
    <ellipse cx="98" cy="128" rx="9" ry="5" fill="#FF8FA8" opacity="0.45"/>
    <ellipse cx="162" cy="128" rx="9" ry="5" fill="#FF8FA8" opacity="0.45"/>
  `;
  switch (expr) {
    case 'sparkly':
      return `
        ${cheeks}
        <circle cx="107" cy="114" r="7" fill="#3B2B2B"/>
        <circle cx="153" cy="114" r="7" fill="#3B2B2B"/>
        <circle cx="105" cy="111" r="2.6" fill="#FFF"/>
        <circle cx="151" cy="111" r="2.6" fill="#FFF"/>
        <circle cx="110" cy="117" r="1.4" fill="#FFE066"/>
        <circle cx="156" cy="117" r="1.4" fill="#FFE066"/>
        <path d="M122 130 Q130 138 138 130" stroke="#46323E" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      `;
    case 'shy':
      return `
        <ellipse cx="96" cy="127" rx="12" ry="6.5" fill="#FF7396" opacity="0.62"/>
        <ellipse cx="164" cy="127" rx="12" ry="6.5" fill="#FF7396" opacity="0.62"/>
        <path d="M100 116 Q107 110 114 116" stroke="#3B2B2B" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M146 116 Q153 110 160 116" stroke="#3B2B2B" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M125 131 Q130 135 135 131" stroke="#46323E" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      `;
    case 'wink':
      return `
        ${cheeks}
        <circle cx="107" cy="114" r="6.5" fill="#3B2B2B"/>
        <circle cx="105" cy="111" r="2.4" fill="#FFF"/>
        <path d="M145 115 Q153 108 161 115" stroke="#3B2B2B" stroke-width="3.2" fill="none" stroke-linecap="round"/>
        <path d="M122 129 Q130 139 138 129" stroke="#E8537E" stroke-width="2.6" fill="#FF9BB8" stroke-linecap="round"/>
      `;
    case 'pout':
      return `
        ${cheeks}
        <line x1="100" y1="103" x2="114" y2="106" stroke="#3B2B2B" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="160" y1="103" x2="146" y2="106" stroke="#3B2B2B" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="107" cy="115" r="6" fill="#3B2B2B"/>
        <circle cx="153" cy="115" r="6" fill="#3B2B2B"/>
        <circle cx="105" cy="113" r="2" fill="#FFF"/>
        <circle cx="151" cy="113" r="2" fill="#FFF"/>
        <path d="M124 133 Q130 128 136 133" stroke="#46323E" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      `;
    case 'cool':
      return `
        ${cheeks}
        <line x1="99" y1="104" x2="115" y2="104" stroke="#3B2B2B" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="145" y1="104" x2="161" y2="104" stroke="#3B2B2B" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse cx="107" cy="114" rx="6.5" ry="4.8" fill="#3B2B2B"/>
        <ellipse cx="153" cy="114" rx="6.5" ry="4.8" fill="#3B2B2B"/>
        <circle cx="105" cy="112" r="2" fill="#FFF"/>
        <circle cx="151" cy="112" r="2" fill="#FFF"/>
        <path d="M123 131 Q132 134 139 128" stroke="#46323E" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      `;
    case 'sleepy':
      return `
        ${cheeks}
        <path d="M99 115 Q107 119 115 115" stroke="#3B2B2B" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <path d="M145 115 Q153 119 161 115" stroke="#3B2B2B" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <ellipse cx="130" cy="132" rx="4" ry="4.5" fill="#FF8FA8"/>
      `;
    case 'kiss':
      return `
        ${cheeks}
        <path d="M100 115 Q107 109 114 115" stroke="#3B2B2B" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <circle cx="153" cy="114" r="6" fill="#3B2B2B"/>
        <circle cx="151" cy="112" r="2" fill="#FFF"/>
        <path d="M126 128 Q131 131 126 134 Q131 137 126 139" stroke="#E8537E" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <text x="166" y="136" font-size="14">💋</text>
      `;
    case 'happy':
    default:
      return `
        ${cheeks}
        <circle cx="107" cy="114" r="6.5" fill="#3B2B2B"/>
        <circle cx="153" cy="114" r="6.5" fill="#3B2B2B"/>
        <circle cx="105" cy="111" r="2.4" fill="#FFF"/>
        <circle cx="151" cy="111" r="2.4" fill="#FFF"/>
        <path d="M120 128 Q130 140 140 128 Z" fill="#FF7A9E" stroke="#46323E" stroke-width="2"/>
      `;
  }
}

function renderShoes(shoesId) {
  const color = findColor(DRESSUP_CATALOG.shoes, shoesId, '#FFFFFF');
  return `
    <ellipse cx="110" cy="274" rx="14" ry="8" fill="${color}" stroke="#46323E" stroke-width="2.2"/>
    <ellipse cx="150" cy="274" rx="14" ry="8" fill="${color}" stroke="#46323E" stroke-width="2.2"/>
  `;
}

function renderBottom(bottomId, topItem) {
  if (topItem?.isDress) return '';
  const color = findColor(DRESSUP_CATALOG.bottom, bottomId, '#FF7FA8');
  if (bottomId === 'pleated_skirt' || bottomId === 'tulle_skirt') {
    return `
      <path d="M98 212 L162 212 L176 248 Q130 256 84 248 Z" fill="${color}" stroke="#46323E" stroke-width="2.2"/>
      <line x1="115" y1="214" x2="108" y2="248" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <line x1="130" y1="214" x2="130" y2="250" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
      <line x1="145" y1="214" x2="152" y2="248" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>
    `;
  }
  if (bottomId === 'shorts') {
    return `
      <path d="M98 212 L162 212 L166 240 L136 240 L130 226 L124 240 L94 240 Z" fill="${color}" stroke="#46323E" stroke-width="2.2"/>
    `;
  }
  return `
    <path d="M98 212 L162 212 L164 264 L136 264 L130 232 L124 264 L96 264 Z" fill="${color}" stroke="#46323E" stroke-width="2.2"/>
    ${bottomId === 'overalls' ? `<rect x="108" y="170" width="8" height="44" fill="${color}" stroke="#46323E" stroke-width="1.8"/><rect x="144" y="170" width="8" height="44" fill="${color}" stroke="#46323E" stroke-width="1.8"/>` : ''}
  `;
}

function renderTop(topItem, skinColor) {
  const color = topItem?.color || '#FF9BB6';
  const id = topItem?.id || 'strawberry_hoodie';

  // Arms
  const arms = `
    <path d="M94 174 Q76 196 82 216" stroke="${skinColor}" stroke-width="13" stroke-linecap="round" fill="none"/>
    <path d="M166 174 Q184 196 178 216" stroke="${skinColor}" stroke-width="13" stroke-linecap="round" fill="none"/>
    <path d="M94 174 Q76 196 82 212" stroke="${color}" stroke-width="15" stroke-linecap="round" fill="none"/>
    <path d="M166 174 Q184 196 178 212" stroke="${color}" stroke-width="15" stroke-linecap="round" fill="none"/>
  `;

  if (topItem?.isDress) {
    return `
      ${arms}
      <path d="M96 168 L164 168 L182 248 Q130 260 78 248 Z" fill="${color}" stroke="#46323E" stroke-width="2.4"/>
      <path d="M114 168 Q130 182 146 168" fill="#FFF" stroke="#46323E" stroke-width="2"/>
      ${id === 'princess_dress' ? `<circle cx="130" cy="192" r="5" fill="#FFF"/>` : `<circle cx="116" cy="212" r="3.5" fill="#FFF"/><circle cx="144" cy="222" r="3.5" fill="#FFF"/>`}
    `;
  }

  return `
    ${arms}
    <path d="M95 168 Q130 162 165 168 L166 218 Q130 224 94 218 Z" fill="${color}" stroke="#46323E" stroke-width="2.4"/>
    ${id === 'sailor_uniform' ? `<path d="M104 168 L130 190 L156 168 Z" fill="#FFF" stroke="#46323E" stroke-width="1.8"/><circle cx="130" cy="190" r="5" fill="#FF6B93"/>` : ''}
    ${id === 'strawberry_hoodie' ? `<text x="122" y="200" font-size="16">🍓</text>` : ''}
    ${id === 'striped_tee' ? `<line x1="96" y1="186" x2="164" y2="186" stroke="#FFF" stroke-width="4"/><line x1="95" y1="202" x2="165" y2="202" stroke="#FFF" stroke-width="4"/>` : ''}
    ${id === 'leather_jacket' || id === 'blazer' ? `<line x1="130" y1="170" x2="130" y2="218" stroke="#FFF" stroke-width="2.2" opacity="0.65"/>` : ''}
  `;
}

function renderAccessory(accId) {
  switch (accId) {
    case 'cat_ears':
      return `
        <polygon points="82,66 94,30 112,58" fill="#46323E"/>
        <polygon points="88,62 95,40 107,57" fill="#FF9BB8"/>
        <polygon points="178,66 166,30 148,58" fill="#46323E"/>
        <polygon points="172,62 165,40 153,57" fill="#FF9BB8"/>
      `;
    case 'beret':
      return `
        <ellipse cx="122" cy="52" rx="46" ry="18" fill="#FF7A9E" stroke="#46323E" stroke-width="2.2" transform="rotate(-10 122 52)"/>
        <line x1="120" y1="32" x2="122" y2="38" stroke="#46323E" stroke-width="3" stroke-linecap="round"/>
      `;
    case 'bow_clip':
      return `
        <path d="M158 58 L178 48 L176 68 Z" fill="#FF6B93" stroke="#46323E" stroke-width="1.8"/>
        <path d="M158 58 L142 48 L144 68 Z" fill="#FF6B93" stroke="#46323E" stroke-width="1.8"/>
        <circle cx="158" cy="58" r="5" fill="#FFE066" stroke="#46323E" stroke-width="1.5"/>
      `;
    case 'cap':
      return `
        <path d="M76 74 Q130 34 184 74 Z" fill="#64B5F6" stroke="#46323E" stroke-width="2.2"/>
        <path d="M72 74 Q130 66 198 78 Q154 84 72 74 Z" fill="#3B8ED4" stroke="#46323E" stroke-width="2"/>
      `;
    case 'crown':
      return `
        <polygon points="104,54 110,32 122,46 130,28 138,46 150,32 156,54" fill="#FFD166" stroke="#46323E" stroke-width="2"/>
        <circle cx="130" cy="45" r="3" fill="#FF5E8E"/>
      `;
    case 'heart_glasses':
      return `
        <rect x="92" y="103" width="28" height="20" rx="8" fill="#FF5E8E" opacity="0.72" stroke="#46323E" stroke-width="2.2"/>
        <rect x="140" y="103" width="28" height="20" rx="8" fill="#FF5E8E" opacity="0.72" stroke="#46323E" stroke-width="2.2"/>
        <line x1="120" y1="112" x2="140" y2="112" stroke="#46323E" stroke-width="2.2"/>
      `;
    case 'round_glasses':
      return `
        <circle cx="107" cy="114" r="14" fill="rgba(255,255,255,0.22)" stroke="#D4AF37" stroke-width="2.4"/>
        <circle cx="153" cy="114" r="14" fill="rgba(255,255,255,0.22)" stroke="#D4AF37" stroke-width="2.4"/>
        <line x1="121" y1="114" x2="139" y2="114" stroke="#D4AF37" stroke-width="2.4"/>
      `;
    case 'scarf':
      return `
        <rect x="102" y="156" width="56" height="16" rx="8" fill="#FF7A9E" stroke="#46323E" stroke-width="2"/>
        <rect x="136" y="166" width="14" height="32" rx="6" fill="#FF9BB8" stroke="#46323E" stroke-width="2"/>
      `;
    default:
      return '';
  }
}

function renderProp(propId) {
  switch (propId) {
    case 'milktea':
      return `<text x="176" y="226" font-size="34">🧋</text>`;
    case 'bouquet':
      return `<text x="174" y="226" font-size="34">💐</text>`;
    case 'teddy':
      return `<text x="174" y="226" font-size="34">🧸</text>`;
    case 'camera':
      return `<text x="174" y="226" font-size="32">📷</text>`;
    case 'wand':
      return `<text x="176" y="222" font-size="34">🪄</text>`;
    case 'balloon':
      return `<text x="178" y="196" font-size="36">🎈</text>`;
    default:
      return '';
  }
}

export function renderChibiSvg(outfit = {}, width = 220) {
  const skinColor = findColor(DRESSUP_CATALOG.skin, outfit.skin, '#FFE8DC');
  const hairColor = findColor(DRESSUP_CATALOG.hairColor, outfit.hairColor, '#3B2B2B');
  const topItem = DRESSUP_CATALOG.top.find((t) => t.id === outfit.top) || DRESSUP_CATALOG.top[0];
  const height = Math.round((width * 320) / 260);

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 320" width="${width}" height="${height}" role="img" aria-label="Q版角色换装预览">
      ${renderBackground(outfit.background)}
      ${renderBackHair(outfit.hair, hairColor)}
      <!-- Legs -->
      <rect x="104" y="242" width="12" height="32" rx="6" fill="${skinColor}" stroke="#46323E" stroke-width="2"/>
      <rect x="144" y="242" width="12" height="32" rx="6" fill="${skinColor}" stroke="#46323E" stroke-width="2"/>
      ${renderShoes(outfit.shoes)}
      ${renderBottom(outfit.bottom, topItem)}
      ${renderTop(topItem, skinColor)}
      <!-- Neck -->
      <rect x="122" y="150" width="16" height="20" rx="6" fill="${skinColor}"/>
      <!-- Ears -->
      <circle cx="78" cy="116" r="9" fill="${skinColor}" stroke="#46323E" stroke-width="2"/>
      <circle cx="182" cy="116" r="9" fill="${skinColor}" stroke="#46323E" stroke-width="2"/>
      <!-- Head -->
      <ellipse cx="130" cy="108" rx="52" ry="48" fill="${skinColor}" stroke="#46323E" stroke-width="2.6"/>
      ${renderExpression(outfit.expression)}
      ${renderFrontHair(outfit.hair, hairColor)}
      ${renderAccessory(outfit.accessory)}
      ${renderProp(outfit.prop)}
    </svg>
  `;
}
