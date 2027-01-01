import type { VocabIndex } from '@/lib/vocab';

export type StoryMood = 'warm' | 'noir' | 'spotlight' | 'mint' | 'violet';

export interface StoryStep {
  stepNumber: number;
  word: string;
  formula: string;
  meaningVi: string;
  sceneText: string;
  mood: StoryMood;
  imageUrl?: string;
}

export interface StoryExpansion {
  word: string;
  note: string;
}

export interface RootStory {
  familyKey: string;
  title: string;
  hook: string;
  rootIntro: string;
  steps: StoryStep[];
  twist?: string;
  expansions: StoryExpansion[];
  miniTwist?: string;
  rawScript: string;
  isCustom?: boolean;
}

export const BUILT_IN_STORIES: Record<string, RootStory> = {
  stat: {
    familyKey: 'stat',
    title: 'Cuộc giằng co lúc 5 giờ chiều',
    hook: 'Trong tiếng Anh, giúp đỡ, khăng khăng và chống lại vốn chỉ là ba cách đứng khác nhau.',
    rootIntro: 'Assist, insist, resist. Cả ba đều mang gốc Latinh SIST / STAT — nghĩa là đứng.',
    steps: [
      {
        stepNumber: 1,
        word: 'assist',
        formula: 'AD + SIST',
        meaningVi: 'Giúp đỡ',
        sceneText:
          '5 giờ chiều trời đổ mưa, xe máy bạn chết máy ngay dốc hầm chung cư. Anh bảo vệ chạy tới đứng ngay bên cạnh phụ đẩy lên dốc. Ad là bên cạnh, sist là đứng — đứng cạnh đỡ một tay là assist.',
        mood: 'warm',
        imageUrl: '/stories/stat-1.jpg',
      },
      {
        stepNumber: 2,
        word: 'insist',
        formula: 'IN + SIST',
        meaningVi: 'Khăng khăng',
        sceneText:
          'Lên tới mặt đất, bạn rút tờ 50 nghìn gửi tiền cà phê. Ảnh xua tay, đứng chôn chân một chỗ nhất quyết không nhận. In là vào/lên trên, sist là đứng — đứng lì không chịu nhúc nhích khỏi ý mình là insist.',
        mood: 'noir',
        imageUrl: '/stories/stat-2.jpg',
      },
      {
        stepNumber: 3,
        word: 'resist',
        formula: 'RE + SIST',
        meaningVi: 'Chống lại',
        sceneText:
          'Bạn cố nhét tiền vào túi áo ảnh, ảnh bật người lùi lại đẩy tay bạn ra. Re là ngược lại, sist là đứng — đứng ngược lại để đẩy ra là resist.',
        mood: 'spotlight',
        imageUrl: '/stories/stat-3.jpg',
      },
    ],
    twist:
      'Cuối cùng bạn chạy sang quán kế bên mua ly trà tắc đặt lên bàn trực rồi chạy mất. Lần đó ảnh không resist kịp nữa, chỉ cười vẫy tay cảm ơn.',
    expansions: [
      { word: 'persist', note: 'Đứng bền bỉ xuyên suốt → kiên trì' },
      { word: 'exist', note: 'Đứng hiện ra ngoài → tồn tại' },
      { word: 'distance', note: 'Đứng tách cách nhau → khoảng cách' },
      { word: 'obstacle', note: 'Vật đứng chắn trước mặt → trở ngại' },
    ],
    miniTwist:
      'Ngay cả từ cost (tốn tiền) cũng từ con + stat mà ra — hai bên đứng lại cùng nhau chốt giá!',
    rawScript: `**[00:00 – 00:03 | Hook]**
Trong tiếng Anh, giúp đỡ, khăng khăng và chống lại vốn chỉ là ba cách đứng khác nhau.

**[00:04 – 00:09 | Giới thiệu gốc từ]**
Assist, insist, resist. Cả ba đều mang gốc Latinh SIST / STAT — nghĩa là đứng.

**[00:10 – 00:22 | Hồi 1 — Assist]**
5 giờ chiều trời đổ mưa, xe máy bạn chết máy ngay dốc hầm chung cư. Anh bảo vệ chạy tới đứng ngay bên cạnh phụ đẩy lên dốc. Ad là bên cạnh, sist là đứng — đứng cạnh đỡ một tay là assist.

**[00:23 – 00:32 | Hồi 2 — Insist]**
Lên tới mặt đất, bạn rút tờ 50 nghìn gửi tiền cà phê. Ảnh xua tay, đứng chôn chân một chỗ nhất quyết không nhận. In là vào/lên trên, sist là đứng — đứng lì không chịu nhúc nhích khỏi ý mình là insist.

**[00:33 – 00:40 | Hồi 3 — Resist]**
Bạn cố nhét tiền vào túi áo ảnh, ảnh bật người lùi lại đẩy tay bạn ra. Re là ngược lại, sist là đứng — đứng ngược lại để đẩy ra là resist.

**[00:41 – 00:49 | Twist & Callback]**
Cuối cùng bạn chạy sang quán kế bên mua ly trà tắc đặt lên bàn trực rồi chạy mất. Lần đó ảnh không resist kịp nữa, chỉ cười vẫy tay cảm ơn.

**[00:50 – 00:58 | Mở rộng nhanh]**
Họ nhà STAT / SIST còn có persist (kiên trì), exist (tồn tại), distance (khoảng cách), và obstacle (trở ngại).

**[00:58 – 01:03 | Mini-twist]**
Ngay cả từ cost (tốn tiền) cũng từ con + stat mà ra — hai bên đứng lại cùng nhau chốt giá!`,
  },

  'fact-root': {
    familyKey: 'fact-root',
    title: 'Chiếc bánh sinh nhật 11 giờ đêm',
    hook: 'Trong tiếng Anh, hoàn hảo, làm lay động và lây nhiễm lại cùng sinh ra từ một chữ: làm.',
    rootIntro: 'Perfect, affect, infect. Điểm chung nằm ở FECT / FACT — gốc Latinh nghĩa là làm.',
    steps: [
      {
        stepNumber: 1,
        word: 'perfect',
        formula: 'PER + FECT',
        meaningVi: 'Hoàn hảo',
        sceneText:
          '11 giờ đêm trước sinh nhật mẹ, bạn tự tay làm bánh tiramisu, rắc từng lớp bột cacao cho tới khi không còn vết lệch nào. Per là xuyên suốt tới cùng, fect là làm — làm trọn vẹn đến cuối cùng là perfect.',
        mood: 'warm',
        imageUrl: '/stories/fact-1.jpg',
      },
      {
        stepNumber: 2,
        word: 'affect',
        formula: 'AD + FECT',
        meaningVi: 'Tác động / Làm xúc động',
        sceneText:
          'Sáng hôm sau mẹ mở tủ lạnh thấy chiếc bánh, mắt đỏ hoe vì biết bạn thức khuya làm. Ad (af-) là hướng tới, fect là làm — làm điều gì đó chạm tới cảm xúc người khác là affect.',
        mood: 'mint',
        imageUrl: '/stories/fact-2.jpg',
      },
      {
        stepNumber: 3,
        word: 'infect',
        formula: 'IN + FECT',
        meaningVi: 'Lây nhiễm',
        sceneText:
          'Chưa kịp cắt bánh thì thằng em chạy tới hắt xì một phát ngay sát đĩa bánh, cả nhà hoảng hồn che mũi. In là vào bên trong, fect là làm/nhuộm — đưa thứ xấu vào bên trong là infect.',
        mood: 'spotlight',
        imageUrl: '/stories/fact-3.jpg',
      },
    ],
    twist:
      'May mà mẹ đã kịp úp nắp lồng bàn trước 2 giây! Chiếc bánh vẫn perfect nguyên vẹn, còn thằng em bị ngồi cách ly cuối bàn.',
    expansions: [
      { word: 'effect', note: 'Kết quả làm ra ngoài → hiệu quả' },
      { word: 'benefit', note: 'Bene (tốt) + làm → lợi ích' },
      { word: 'factory', note: 'Nơi làm hàng loạt → nhà máy' },
      { word: 'artificial', note: 'Art (kỹ thuật) + làm → nhân tạo' },
    ],
    miniTwist: 'Còn từ difficult (khó) đơn giản là dis + fact — thứ không dễ để làm!',
    rawScript: `**[00:00 – 00:03 | Hook]**
Trong tiếng Anh, hoàn hảo, làm lay động và lây nhiễm lại cùng sinh ra từ một chữ: làm.

**[00:04 – 00:09 | Giới thiệu gốc từ]**
Perfect, affect, infect. Điểm chung nằm ở FECT / FACT — gốc Latinh nghĩa là làm.

**[00:10 – 00:22 | Hồi 1 — Perfect]**
11 giờ đêm trước sinh nhật mẹ, bạn tự tay làm bánh tiramisu, rắc từng lớp bột cacao cho tới khi không còn vết lệch nào. Per là xuyên suốt tới cùng, fect là làm — làm trọn vẹn đến cuối cùng là perfect.

**[00:23 – 00:32 | Hồi 2 — Affect]**
Sáng hôm sau mẹ mở tủ lạnh thấy chiếc bánh, mắt đỏ hoe vì biết bạn thức khuya làm. Ad (af-) là hướng tới, fect là làm — làm điều gì đó chạm tới cảm xúc người khác là affect.

**[00:33 – 00:40 | Hồi 3 — Infect]**
Chưa kịp cắt bánh thì thằng em chạy tới hắt xì một phát ngay sát đĩa bánh, cả nhà hoảng hồn che mũi. In là vào bên trong, fect là làm/nhuộm — đưa thứ xấu vào bên trong là infect.

**[00:41 – 00:49 | Twist & Callback]**
May mà mẹ đã kịp úp nắp lồng bàn trước 2 giây! Chiếc bánh vẫn perfect nguyên vẹn, còn thằng em bị ngồi cách ly cuối bàn.

**[00:50 – 00:58 | Mở rộng nhanh]**
Cùng họ FACT / FECT còn có effect (hiệu quả), benefit (lợi ích), factory (nhà máy) và artificial (nhân tạo).

**[00:58 – 01:03 | Mini-twist]**
Còn từ difficult (khó) đơn giản là dis + fact — thứ không dễ để làm!`,
  },

  pos: {
    familyKey: 'pos',
    title: 'Buổi họp thứ Hai 30 phút',
    hook: 'Trong tiếng Anh, đề xuất, phản đối và phơi bày đều bắt nguồn từ một hành động: đặt lên bàn.',
    rootIntro: 'Propose, oppose, expose. Cả ba cùng mang gốc Latinh POS / PON — nghĩa là đặt.',
    steps: [
      {
        stepNumber: 1,
        word: 'propose',
        formula: 'PRO + POSE',
        meaningVi: 'Đề xuất',
        sceneText:
          'Đầu buổi họp thứ Hai, bạn tự tin đặt bản kế hoạch mới ngay giữa bàn trước mặt cả nhóm. Pro là về phía trước, pose là đặt — đặt ý tưởng ra phía trước cho mọi người xem là propose.',
        mood: 'warm',
        imageUrl: '/stories/pos-1.jpg',
      },
      {
        stepNumber: 2,
        word: 'oppose',
        formula: 'OB + POSE',
        meaningVi: 'Phản đối',
        sceneText:
          'Chưa đọc hết trang hai, trưởng phòng đặt tập báo cáo chi phí chặn ngay đối diện kế hoạch của bạn. Ob (op-) là ngược chiều, pose là đặt — đặt thứ gì đó chặn ngược lại là oppose.',
        mood: 'noir',
        imageUrl: '/stories/pos-2.jpg',
      },
      {
        stepNumber: 3,
        word: 'expose',
        formula: 'EX + POSE',
        meaningVi: 'Phơi bày',
        sceneText:
          'Bạn bật slide cuối, đặt toàn bộ bảng số liệu thật ra ánh sáng — phương án cũ đang đốt 40 triệu mỗi tháng. Ex là ra ngoài, pose là đặt — đặt ra ngoài chỗ sáng cho ai cũng thấy là expose.',
        mood: 'spotlight',
      },
    ],
    twist:
      'Cả phòng im lặng 5 giây rồi sếp gật đầu: "Chốt theo bản cậu vừa propose." Người oppose mạnh nhất chỉ cần thấy sự thật được expose rõ ràng.',
    expansions: [
      { word: 'compose', note: 'Đặt ghép lại với nhau → sáng tác, cấu thành' },
      { word: 'deposit', note: 'Đặt tiền xuống → đặt cọc, gửi tiền' },
      { word: 'postpone', note: 'Đặt lùi về sau → trì hoãn' },
      { word: 'purpose', note: 'Thứ đặt ra phía trước để nhắm tới → mục đích' },
    ],
    miniTwist: 'Ngay cả từ position (vị trí) cũng đơn giản là chỗ bạn đang được đặt vào!',
    rawScript: `**[00:00 – 00:03 | Hook]**
Trong tiếng Anh, đề xuất, phản đối và phơi bày đều bắt nguồn từ một hành động: đặt lên bàn.

**[00:04 – 00:09 | Giới thiệu gốc từ]**
Propose, oppose, expose. Cả ba cùng mang gốc Latinh POS / PON — nghĩa là đặt.

**[00:10 – 00:22 | Hồi 1 — Propose]**
Đầu buổi họp thứ Hai, bạn tự tin đặt bản kế hoạch mới ngay giữa bàn trước mặt cả nhóm. Pro là về phía trước, pose là đặt — đặt ý tưởng ra phía trước cho mọi người xem là propose.

**[00:23 – 00:32 | Hồi 2 — Oppose]**
Chưa đọc hết trang hai, trưởng phòng đặt tập báo cáo chi phí chặn ngay đối diện kế hoạch của bạn. Ob (op-) là ngược chiều, pose là đặt — đặt thứ gì đó chặn ngược lại là oppose.

**[00:33 – 00:40 | Hồi 3 — Expose]**
Bạn bật slide cuối, đặt toàn bộ bảng số liệu thật ra ánh sáng — phương án cũ đang đốt 40 triệu mỗi tháng. Ex là ra ngoài, pose là đặt — đặt ra ngoài chỗ sáng cho ai cũng thấy là expose.

**[00:41 – 00:49 | Twist & Callback]**
Cả phòng im lặng 5 giây rồi sếp gật đầu: "Chốt theo bản cậu vừa propose." Người oppose mạnh nhất chỉ cần thấy sự thật được expose rõ ràng.

**[00:50 – 00:58 | Mở rộng nhanh]**
Cùng họ POS / PON còn có compose (sáng tác), deposit (đặt cọc), postpone (trì hoãn) và purpose (mục đích).

**[00:58 – 01:03 | Mini-twist]**
Ngay cả từ position (vị trí) cũng đơn giản là chỗ bạn đang được đặt vào!`,
  },

  spect: {
    familyKey: 'spect',
    title: 'Ông hàng xóm 2 giờ sáng',
    hook: 'Trong tiếng Anh, tôn trọng và nghi ngờ là những người anh em ruột với nhau.',
    rootIntro: 'Respect, suspect. Thấy gì chưa? Cả hai đều có SPECT, gốc Latinh, có nghĩa là nhìn.',
    steps: [
      {
        stepNumber: 1,
        word: 'respect',
        formula: 'RE + SPECT',
        meaningVi: 'Tôn trọng',
        sceneText:
          'Xóm bạn có một ông hàng xóm mới dọn về. Sáng đầu tiên, ông ấy quét sạch cả con hẻm. Bạn đi qua rồi còn phải ngoái lại nhìn. Re là lại, spect là nhìn — respect là tôn trọng.',
        mood: 'warm',
        imageUrl: '/stories/spect-1.jpg',
      },
      {
        stepNumber: 2,
        word: 'suspect',
        formula: 'SUB + SPECT',
        meaningVi: 'Nghi ngờ',
        sceneText:
          '2 giờ sáng hôm sau, ông ấy lôi một cái bao đen to đùng ra khỏi nhà. Bạn thập thò dưới cửa sổ, hé mắt nhìn lên. Sub là ở dưới, spect là nhìn — suspect là nghi ngờ.',
        mood: 'noir',
        imageUrl: '/stories/spect-2.jpg',
      },
      {
        stepNumber: 3,
        word: 'inspect',
        formula: 'IN + SPECT',
        meaningVi: 'Kiểm tra kỹ',
        sceneText:
          'Chịu hết nổi, bạn chạy ra mở bao, nhìn thẳng vào trong. In là vào trong, spect là nhìn — inspect là kiểm tra kỹ.',
        mood: 'spotlight',
        imageUrl: '/stories/spect-3.jpg',
      },
    ],
    twist:
      'Trong bao chỉ là rác! Ông ấy đi đổ rác giúp cả xóm. Bạn quay về, đi được mấy bước, lại ngoái lại nhìn. Và đó là respect.',
    expansions: [
      { word: 'expect', note: 'Nhìn ra ngoài ngóng → trông đợi' },
      { word: 'prospect', note: 'Nhìn về phía trước → triển vọng' },
      { word: 'spectator', note: 'Người ngồi nhìn → khán giả' },
      { word: 'perspective', note: 'Nhìn xuyên qua → góc nhìn' },
    ],
    miniTwist:
      'Và cũng có cả spicy là cay nữa — nó còn là bà con xa của spect nữa đó!',
    rawScript: `**[00:00 – 00:03 | Hook]**
Trong tiếng Anh, tôn trọng và nghi ngờ là những người anh em ruột với nhau.

**[00:04 – 00:09 | Giới thiệu gốc từ]**
Respect, suspect. Thấy gì chưa? Cả hai đều có SPECT, gốc Latinh, có nghĩa là nhìn.

**[00:10 – 00:22 | Hồi 1 — Respect]**
Giờ hãy tưởng tượng xem, xóm bạn có một ông hàng xóm mới dọn về. Sáng đầu tiên, ông ấy quét sạch cả con hẻm. Bạn đi qua rồi còn phải ngoái lại nhìn. Re là lại, spect là nhìn, respect là tôn trọng.

**[00:23 – 00:32 | Hồi 2 — Suspect]**
2 giờ sáng hôm sau, ông ấy lôi một cái bao đen to đùng ra khỏi nhà. Bạn thập thò dưới cửa sổ, hé mắt nhìn lên. Sub là ở dưới, spect là nhìn, suspect là nghi ngờ.

**[00:33 – 00:39 | Hồi 3 — Inspect]**
Chịu hết nổi, bạn chạy ra mở bao, nhìn thẳng vào trong. In là vào trong, spect là nhìn, inspect là kiểm tra kỹ.

**[00:40 – 00:48 | Twist & Callback]**
Trong bao chỉ là rác! Ông ấy đi đổ rác giúp cả xóm. Bạn quay về, đi được mấy bước, lại ngoái lại nhìn. Và đó là respect.

**[00:48 – 00:58 | Mở rộng nhanh]**
Mà họ nhà spect đâu chỉ có ba anh em! Nhìn ra ngoài ngóng nè là expect, trông đợi. Nhìn về phía trước là prospect, triển vọng. Người ngồi nhìn là spectator, khán giả.

**[00:58 – 01:02 | Mini-twist]**
Và cũng có cả spicy là cay nữa, nhưng mà nó còn là bà con xa của spect nữa đó.`,
  },
};

const MOOD_CYCLE: StoryMood[] = ['warm', 'noir', 'spotlight', 'mint', 'violet'];

/**
 * Parse a timestamped Vietnamese video script (format: `**[00:10 – 00:22 | Hồi 1 — Respect]**`)
 * into an interactive RootStory with linked B2-and-below word cards.
 */
export function parseStoryScript(
  familyKey: string,
  rawScript: string,
  index?: VocabIndex,
  customTitle?: string
): RootStory {
  const normalized = rawScript.replace(/\r\n/g, '\n').trim();
  const sectionRe = /\*\*\[[^\]]*\|\s*([^\]]+)\]\*\*/g;
  const matches = [...normalized.matchAll(sectionRe)];

  const family = index?.families[familyKey];
  const rootLabel = family?.label.split('/')[0]?.trim() || familyKey.toUpperCase();

  let hook = '';
  let rootIntro = '';
  let twist = '';
  let miniTwist = '';
  const steps: StoryStep[] = [];
  const expansions: StoryExpansion[] = [];

  for (let i = 0; i < matches.length; i++) {
    const header = matches[i][1].trim();
    const start = (matches[i].index ?? 0) + matches[i][0].length;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? normalized.length) : normalized.length;
    const body = normalized.slice(start, end).trim();
    const lower = header.toLowerCase();

    if (lower.includes('hook')) {
      hook = body;
    } else if (lower.includes('giới thiệu') || lower.includes('gốc')) {
      rootIntro = body;
    } else if (lower.includes('hồi') || lower.includes('step') || lower.includes('cảnh')) {
      const dashParts = header.split(/[—–-]/).map((s) => s.trim());
      const rawWord = (dashParts[1] || '').toLowerCase().replace(/[^a-z-]/g, '');
      const word = rawWord || `step-${steps.length + 1}`;
      const meaningMatch = body.match(new RegExp(`${word}\\s+là\\s+([^.!?\\n]+)`, 'i'));
      const prefixGuess = word.replace(new RegExp(rootLabel.toLowerCase() + '.*$'), '');
      const formula =
        prefixGuess && prefixGuess !== word
          ? `${prefixGuess.toUpperCase()} + ${rootLabel}`
          : word.toUpperCase();

      steps.push({
        stepNumber: steps.length + 1,
        word,
        formula,
        meaningVi: meaningMatch ? meaningMatch[1].trim() : word,
        sceneText: body,
        mood: MOOD_CYCLE[steps.length % MOOD_CYCLE.length],
      });
    } else if (lower.includes('mini-twist') || lower.includes('mini twist')) {
      miniTwist = body;
    } else if (lower.includes('twist') || lower.includes('callback') || lower.includes('kết')) {
      twist = body;
    } else if (lower.includes('mở rộng') || lower.includes('expansion')) {
      // Extract English words mentioned in the expansion paragraph that exist in the root or index.
      const tokens = [...new Set((body.match(/\b[a-zA-Z]{3,}\b/g) || []).map((t) => t.toLowerCase()))];
      for (const t of tokens) {
        if (t === familyKey || steps.some((s) => s.word === t)) continue;
        if (!index || Object.hasOwn(index.words, t)) {
          const noteMatch = body.match(new RegExp(`${t}[,:]?\\s*([^.!?\\n]+)`, 'i'));
          expansions.push({
            word: t,
            note: noteMatch ? noteMatch[1].trim() : 'Từ cùng gốc',
          });
        }
      }
    }
  }

  // Fallback if user pasted plain paragraphs without **[mm:ss | ...]** headers
  if (steps.length === 0 && normalized) {
    const paragraphs = normalized.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    hook = hook || paragraphs[0] || '';
    paragraphs.slice(1, 4).forEach((p, idx) => {
      const engWord = (p.match(/\b[a-zA-Z]{4,}\b/) || [`word-${idx + 1}`])[0].toLowerCase();
      steps.push({
        stepNumber: idx + 1,
        word: engWord,
        formula: engWord.toUpperCase(),
        meaningVi: `Hồi ${idx + 1}`,
        sceneText: p,
        mood: MOOD_CYCLE[idx % MOOD_CYCLE.length],
      });
    });
  }

  return {
    familyKey,
    title: customTitle?.trim() || `Story ${family?.label || familyKey.toUpperCase()}`,
    hook: hook || `Câu chuyện ghi nhớ gốc ${family?.label || familyKey.toUpperCase()}`,
    rootIntro,
    steps,
    twist: twist || undefined,
    expansions,
    miniTwist: miniTwist || undefined,
    rawScript: normalized,
    isCustom: true,
  };
}

export function getAllStories(customStories: Record<string, RootStory>): Record<string, RootStory> {
  return {
    ...BUILT_IN_STORIES,
    ...customStories,
  };
}
