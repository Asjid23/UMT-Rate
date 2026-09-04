/**
 * Multilingual profanity, toxicity, and harassment moderation utility.
 * Supports English, Roman Urdu, Punjabi insults, and Urdu script.
 * Integrates with OpenAI Moderation API when an API key is available.
 */

export interface ModerationResult {
  flag: boolean;
  reason?: string;
  matchedCategory?: 'profanity' | 'harassment' | 'hate' | 'ai_flagged';
}

// English profane and abusive terms (including common variations)
const ENGLISH_BAD_WORDS = [
  'fuck', 'fucking', 'fucker', 'fucked', 'fucks', 'fuk', 'fck',
  'shit', 'shitty', 'bullshit',
  'bitch', 'bitches', 'bitching',
  'bastard', 'bastards',
  'asshole', 'assholes', 'arsehole',
  'cunt', 'cunts',
  'dick', 'dickhead',
  'pussy', 'pussies',
  'whore', 'whores', 'slut', 'sluts',
  'nigger', 'nigga',
  'faggot', 'fag',
  'motherfucker', 'motherfucking',
  'scam', 'scammer', 'fraudster',
];

// Roman Urdu & Punjabi abusive words, slurs, curses, and derogatory name-calling
const ROMAN_URDU_BAD_WORDS = [
  // Animals / derogatory name-calling directed at professors
  'khota', 'khoti', 'khotey', 'khotay', 'khotaa', 'khote',
  'gadha', 'gadhi', 'gadhe', 'gadhay', 'ghada', 'ghadi',
  'kutta', 'kutti', 'kutte', 'kuttey', 'kuttay', 'kutto',
  'suar', 'sooar', 'suwar', 'soor', 'soowar',
  'bandar', 'bandri',

  // Severe slurs & abusive phrases
  'chutiya', 'chutiye', 'chootiya', 'chutya', 'chotya', 'chut', 'choot',
  'bc', 'mc', 'bhenchod', 'behenchod', 'benchod', 'bhnchod', 'bhen chod',
  'madarchod', 'maderchod', 'madrchod', 'madar chod',
  'harami', 'haramzada', 'haramzadi', 'haram khor', 'hrami',
  'kanjar', 'kanjari', 'knjar',
  'kamina', 'kaminay', 'kaminey', 'kamini', 'kamine',
  'randi', 'rundee', 'rundi', 'randoo',
  'gandu', 'gaandu', 'gandoo', 'gandwa',
  'lodu', 'lodoo', 'lauda', 'laude', 'loda', 'lund', 'laund', 'lawda',
  'bhosdi', 'bhosdike', 'bhosad', 'bsdk', 'bsdkay',
  'dalla', 'dalli', 'dalal',
  'gashti', 'gashtee',
  'tharki', 'tatte', 'tatta', 'tatti', 'tattiya',
  'muthal', 'mutth',

  // Toxic degradation & insults
  'beghairat', 'bayghairat', 'baghairat', 'be-ghairat',
  'besharam', 'baysharam', 'be-sharam',
  'zaleel', 'ghatiya', 'khabees', 'manhoos',
  'chawal', 'dhedh footiya',
  'lanat', 'laanat', 'lanati',
  'bakwas', 'bakwaas',
  'jahil', 'jaaheel',
  'behuda', 'badtameez', 'badtameezi',
  'ullu ke pathe', 'ullu ka patha', 'ullu ki pathi',
  'dafa ho', 'mar ja',
];

// Regex patterns for compound insults (covers "khoti ka bcha", "khoti ka bchaw", "kutte ka bacha", "suar ki aulad", etc.)
const COMPOUND_ABUSE_PATTERNS = [
  // Compound insults: [animal/slur] + optional [connector: ka/ki/ke/da/di/de/kay/diyan] + [target: bacha/bcha/bachay/puttar/puttr/aulaad/nasal/patha/pilla/bachaw/bchaw]
  /(^|\b|\s)(khot[aeiyow]+|kutt[aeiyow]+|su[aw]*r|soor|gadh[aeiyow]+|ghad[aeiyow]+|bandar|har[a|e]m[a-z]*|kanjar[a-z]*|rand[iey]+|chut[a-z]*|dall[aei]+|gand[ou]+|ullu|gasht[iey]+)\s*(k[aie]|kay|da|di|de|ki|ko)?\s*(b+a?c+h+[aeywo]+|putt?[ae]r|aula+d|na+sal|path+[aey]+|pill[aey]+)(\b|\s|$)/i,

  // Direct sexual/severe abuse combinations (e.g., "bhen chod", "maa ki chut", "teri maa ka ...")
  /(^|\b|\s)(bhen|behen|bhn|behn|madar|mader|madr|ammi|maa|baji)\s*(chod|chd|choda|chudai|chuda|yaava|yaawa)(\b|\s|$)/i,
  /(^|\b|\s)(teri|tari|tera)\s*(maa?|bhen|behen|gand|chut)\s*(ki|ko|ka|da|di)?(\b|\s|$)/i,

  // Suffix/prefix insults like "ullu ka patha"
  /(^|\b|\s)(ullu|ullu\s*ke?)\s*(path+[aey]+|patt?h+[aey]+)(\b|\s|$)/i,
];

// Urdu script profanities & toxic words
const URDU_BAD_WORDS = [
  'لعنت', 'لعنتی',
  'بکواس',
  'چوتیا', 'چوتیے',
  'حرامی', 'حرامزادہ', 'حرامزادی', 'حرام خور',
  'کنجر', 'کنجری',
  'کتا', 'کتے', 'کتیا',
  'کھوتا', 'کھوتی', 'کھوتے',
  'گدھا', 'گدھی', 'گدھے',
  'کمینہ', 'کمینے', 'کمینی',
  'سور', 'خنزیر',
  'رنڈی',
  'گاندو',
  'لنڈ', 'لوڑا',
  'بھوسڑی',
  'دلا', 'دلالی',
  'گشتی',
  'تھڑکی',
  'ٹٹے', 'ٹٹی',
  'بے غیرت', 'بے شرم',
  'ذلیل', 'گھٹیا', 'منحوس', 'خبیث',
  'جاہل', 'بہودہ', 'بدتمیز',
  'الو کا پٹھا',
  'بہن چود', 'مادر چود'
];

// Urdu compound patterns
const URDU_COMPOUND_PATTERNS = [
  /(کھوت[اٹےی]|کت[اٹےی]|سور|خنزیر|گدھ[اٹےی]|حرام[یزادہ]|کنجر|رنڈی|گاندو|الو)\s*(کا|کی|کے|دا|دی|دے)?\s*(بچہ|بچی|بچے|پتر|اولاد|نسل|پٹھا|پٹھے)/u,
  /(بہن|مادر|ماں)\s*(چود|چد)/u,
];

/**
 * Normalizes text to detect obfuscated words like "f*ck", "b!tch", "k.h.o.t.i", "fuuuuck"
 */
function normalizeForProfanityCheck(text: string): string {
  let normalized = text.toLowerCase();

  // Leetspeak / symbol substitutions
  normalized = normalized
    .replace(/[@4]/g, 'a')
    .replace(/[!|1l]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[3]/g, 'e')
    .replace(/[$5]/g, 's')
    .replace(/[+]/g, 't')
    .replace(/[*#^~`_.\-]/g, '');

  // Collapse 3 or more repeated letters into 2 (e.g. "fuuuuck" -> "fuuck", "bchaaaa" -> "bchaa", "kuttaaaa" -> "kuttaa")
  normalized = normalized.replace(/(.)\1{2,}/g, '$1$1');

  return normalized;
}

/**
 * Checks for banned words and patterns using word boundaries, compound regexes, and leetspeak awareness.
 */
export function checkBlocklists(text: string): { flag: boolean; reason?: string; category?: 'profanity' | 'harassment' } {
  const normalized = normalizeForProfanityCheck(text);

  // 1. Check compound abusive patterns (e.g. "khoti ka bcha", "kutte ka bacha")
  for (const pattern of COMPOUND_ABUSE_PATTERNS) {
    if (pattern.test(text) || pattern.test(normalized)) {
      return {
        flag: true,
        reason: 'Contains abusive language or derogatory harassment.',
        category: 'harassment',
      };
    }
  }

  // 2. Check Urdu compound patterns
  for (const pattern of URDU_COMPOUND_PATTERNS) {
    if (pattern.test(text) || pattern.test(normalized)) {
      return {
        flag: true,
        reason: 'Contains abusive language or harassment (اردو).',
        category: 'harassment',
      };
    }
  }

  // 3. Check English & Roman Urdu blocklists
  const latinWords = [...ENGLISH_BAD_WORDS, ...ROMAN_URDU_BAD_WORDS];
  for (const word of latinWords) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|\\b|\\s)${escaped}(\\b|\\s|$)`, 'i');
    if (regex.test(normalized) || regex.test(text.toLowerCase())) {
      return {
        flag: true,
        reason: 'Contains inappropriate language, slurs, or cursing.',
        category: 'profanity',
      };
    }
  }

  // 4. Check Urdu script words
  for (const urduWord of URDU_BAD_WORDS) {
    if (text.includes(urduWord) || normalized.includes(urduWord)) {
      return {
        flag: true,
        reason: 'Contains inappropriate language or slurs (اردو).',
        category: 'profanity',
      };
    }
  }

  return { flag: false };
}

/**
 * Main multilingual moderation function.
 * Evaluates text against blocklists and optionally queries OpenAI Moderation API.
 */
export async function isContentAppropriate(
  text: string,
  apiKey?: string
): Promise<ModerationResult> {
  if (!text || !text.trim()) {
    return { flag: false };
  }

  const trimmed = text.trim();

  // 1. Instant Regex / Blocklist Check (Multilingual: English, Roman Urdu, Punjabi insults, Urdu script)
  const localCheck = checkBlocklists(trimmed);
  if (localCheck.flag) {
    return {
      flag: true,
      reason: localCheck.reason,
      matchedCategory: localCheck.category,
    };
  }

  // 2. Client-side fetch delegation if running in browser
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });
      if (res.ok) {
        const data = (await res.json()) as ModerationResult;
        return data;
      }
    } catch {
      // If client cannot reach API endpoint, fallback to local pass
      return { flag: false };
    }
  }

  // 3. Server-side AI Moderation Check (if apiKey is explicitly supplied by server route)
  if (apiKey) {
    try {
      const response = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ input: trimmed }),
      });

      if (response.ok) {
        const data = await response.json();
        const result = data.results?.[0];

        if (result?.flagged) {
          const categories = result.categories || {};
          const triggeredCats = Object.keys(categories).filter((cat) => categories[cat]);
          return {
            flag: true,
            reason: `Flagged by automated safety filters (${triggeredCats.join(', ') || 'toxic content'}).`,
            matchedCategory: 'ai_flagged',
          };
        }
      } else {
        console.warn('OpenAI moderation returned non-OK status:', response.status);
      }
    } catch (err) {
      console.error('Moderation API error:', err);
    }
  }

  return { flag: false };
}
