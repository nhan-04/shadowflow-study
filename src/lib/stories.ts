export type StoryMood = 'warm' | 'noir' | 'spotlight' | 'mint' | 'violet';

export interface StoryStep {
  stepNumber: number;
  word: string;
  formula: string;
  meaningVi: string;
  sceneText: string;
  exampleEn: string;
  exampleVi: string;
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
}

export const BUILT_IN_STORIES: Record<string, RootStory> = {
  stat: {
    familyKey: 'stat',
    title: 'Cuộc giằng co lúc 5 giờ chiều',
    hook: 'Trong tiếng Anh, giúp đỡ, khăng khăng, chống lại, kiên trì và tồn tại đều bắt nguồn từ một tư thế: ĐỨNG.',
    rootIntro:
      'Assist, insist, resist, persist, obstacle, exist. Cả sáu từ đều mang gốc Latinh SIST / STAT — nghĩa là đứng.',
    steps: [
      {
        stepNumber: 1,
        word: 'assist',
        formula: 'AD + SIST',
        meaningVi: 'Giúp đỡ',
        sceneText:
          '5 giờ chiều trời đổ mưa, xe máy bạn chết máy ngay dốc hầm chung cư. Anh bảo vệ chạy tới đứng ngay bên cạnh phụ đẩy lên dốc. Ad là bên cạnh, sist là đứng — đứng cạnh đỡ một tay là assist.',
        exampleEn: 'The guard rushed over to assist me with my motorbike.',
        exampleVi: 'Anh bảo vệ chạy tới giúp tôi đẩy xe máy.',
        mood: 'warm',
        imageUrl: '/stories/stat-1.jpg',
      },
      {
        stepNumber: 2,
        word: 'insist',
        formula: 'IN + SIST',
        meaningVi: 'Khăng khăng',
        sceneText:
          'Lên tới mặt đất, bạn rút tờ 50 nghìn gửi tiền cà phê. Ảnh xua tay, đứng chôn chân một chỗ nhất quyết không nhận. In là lên trên, sist là đứng — đứng lì không chịu nhúc nhích khỏi ý mình là insist.',
        exampleEn: 'He insisted that helping residents was just his job.',
        exampleVi: 'Anh ấy khăng khăng rằng giúp cư dân chỉ là việc nên làm.',
        mood: 'noir',
        imageUrl: '/stories/stat-2.jpg',
      },
      {
        stepNumber: 3,
        word: 'resist',
        formula: 'RE + SIST',
        meaningVi: 'Chống lại',
        sceneText:
          'Bạn cố nhét tờ tiền vào túi áo ảnh, ảnh bật người lùi lại đẩy nhẹ tay bạn ra. Re là ngược lại, sist là đứng — đứng ngược chiều để cản lại là resist.',
        exampleEn: 'She could not resist smiling when she saw the gift.',
        exampleVi: 'Cô ấy không thể cưỡng lại nụ cười khi thấy món quà.',
        mood: 'spotlight',
        imageUrl: '/stories/stat-3.jpg',
      },
      {
        stepNumber: 4,
        word: 'persist',
        formula: 'PER + SIST',
        meaningVi: 'Kiên trì',
        sceneText:
          'Mưa càng lúc càng to, nhưng bạn vẫn kiên trì đứng đợi quán nước bên kia đường pha xong ly trà tắc nóng để mang về cảm ơn ảnh. Per là xuyên suốt, sist là đứng — đứng bền bỉ từ đầu đến cuối là persist.',
        exampleEn: 'If you persist with daily practice, your English will improve.',
        exampleVi: 'Nếu bạn kiên trì luyện mỗi ngày, tiếng Anh sẽ tiến bộ.',
        mood: 'violet',
        imageUrl: '/stories/stat-4.jpg',
      },
      {
        stepNumber: 5,
        word: 'obstacle',
        formula: 'OB + STA',
        meaningVi: 'Trở ngại',
        sceneText:
          'Quay lại cổng hầm, thanh barie vàng và mấy cọc giao thông đang đứng chắn ngang lối đi khiến bạn phải vòng đường khác. Ob là chắn trước mặt, sta là đứng — thứ đứng chắn ngang đường là obstacle.',
        exampleEn: 'Fear of making mistakes is the biggest obstacle to speaking.',
        exampleVi: 'Nỗi sợ nói sai là trở ngại lớn nhất khi giao tiếp.',
        mood: 'noir',
        imageUrl: '/stories/stat-5.jpg',
      },
      {
        stepNumber: 6,
        word: 'exist',
        formula: 'EX + SIST',
        meaningVi: 'Tồn tại',
        sceneText:
          'Bạn đặt ly trà tắc lên bàn trực rồi chạy biến. Ảnh cười vẫy tay dưới ánh đèn vàng — khoảnh khắc đó khiến bạn tin rằng sự tử tế thật sự vẫn luôn tồn tại. Ex là hiện ra ngoài, sist là đứng — đứng hiện hữu ra là exist.',
        exampleEn: 'Real kindness still exists in busy cities.',
        exampleVi: 'Sự tử tế thật sự vẫn tồn tại giữa thành phố bận rộn.',
        mood: 'mint',
        imageUrl: '/stories/stat-6.jpg',
      },
    ],
    twist:
      'Chỉ một buổi chiều kẹt xe dưới mưa, từ assist đến exist — cả 6 từ đều xoay quanh một chữ "đứng" theo từng hướng khác nhau.',
    expansions: [
      { word: 'distance', note: 'Đứng tách cách nhau → khoảng cách' },
      { word: 'stable', note: 'Đứng vững không lung lay → ổn định' },
      { word: 'consist', note: 'Đứng tụ cùng nhau → bao gồm' },
      { word: 'status', note: 'Vị thế đang đứng → trạng thái, địa vị' },
    ],
    miniTwist:
      'Mẹo nhớ thêm: mỗi khi gặp gốc STA / SIST, hãy hình dung xem nhân vật đang đứng cạnh, đứng chắn hay đứng bền bỉ!',
  },

  'fact-root': {
    familyKey: 'fact-root',
    title: 'Chiếc bánh sinh nhật 11 giờ đêm',
    hook: 'Trong tiếng Anh, hoàn hảo, làm lay động, lây nhiễm, hiệu quả và lợi ích đều chung một gốc: LÀM.',
    rootIntro:
      'Perfect, affect, infect, effect, benefit, artificial. Điểm chung nằm ở FECT / FACT / FIT — gốc Latinh nghĩa là làm.',
    steps: [
      {
        stepNumber: 1,
        word: 'perfect',
        formula: 'PER + FECT',
        meaningVi: 'Hoàn hảo',
        sceneText:
          '11 giờ đêm trước sinh nhật mẹ, bạn tự tay làm bánh tiramisu, rắc từng lớp bột cacao cho tới khi không còn vết lệch nào. Per là xuyên suốt tới cùng, fect là làm — làm trọn vẹn đến cuối là perfect.',
        exampleEn: 'The homemade cake looked completely perfect.',
        exampleVi: 'Chiếc bánh tự làm trông hoàn hảo không tì vết.',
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
        exampleEn: 'The surprise gift deeply affected my mother.',
        exampleVi: 'Món quà bất ngờ khiến mẹ tôi vô cùng xúc động.',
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
        exampleEn: 'Wash your hands so the flu does not infect the whole family.',
        exampleVi: 'Rửa tay đi để cảm cúm không lây cho cả nhà.',
        mood: 'spotlight',
        imageUrl: '/stories/fact-3.jpg',
      },
      {
        stepNumber: 4,
        word: 'effect',
        formula: 'EX + FECT',
        meaningVi: 'Hiệu quả / Kết quả',
        sceneText:
          'May mà mẹ đã kịp úp chiếc lồng bàn lưới trước đúng 2 giây! Kết quả là chiếc bánh vẫn nguyên vẹn thơm lừng. Ex là ra ngoài, fect là làm — kết quả tạo ra bên ngoài là effect.',
        exampleEn: 'Covering the cake right away had an immediate effect.',
        exampleVi: 'Úp lồng bàn ngay lập tức mang lại hiệu quả tức thì.',
        mood: 'warm',
        imageUrl: '/stories/fact-4.jpg',
      },
      {
        stepNumber: 5,
        word: 'benefit',
        formula: 'BENE + FIT',
        meaningVi: 'Lợi ích',
        sceneText:
          'Cả nhà quây quần cắt bánh ăn sáng, ai cũng vui vẻ nạp đầy năng lượng cho ngày mới. Bene là tốt, fit (từ fact) là làm — làm điều tốt đẹp mang lại giá trị là benefit.',
        exampleEn: 'Cooking together brings real benefits to family bonding.',
        exampleVi: 'Cùng nhau nấu nướng mang lại lợi ích thật sự cho sự gắn kết gia đình.',
        mood: 'mint',
        imageUrl: '/stories/fact-5.jpg',
      },
      {
        stepNumber: 6,
        word: 'artificial',
        formula: 'ART + FIC',
        meaningVi: 'Nhân tạo',
        sceneText:
          'Mẹ bảo bánh tự làm ngon hơn hẳn bánh hộp bọc nylon ngoài tiệm vì chẳng có phẩm màu nhân tạo nào. Art là kỹ thuật, fic là làm — làm bằng kỹ thuật thay vì tự nhiên là artificial.',
        exampleEn: 'This dessert contains no artificial colors or flavors.',
        exampleVi: 'Món tráng miệng này không chứa phẩm màu hay hương liệu nhân tạo.',
        mood: 'violet',
        imageUrl: '/stories/fact-6.jpg',
      },
    ],
    twist:
      'Chiếc bánh tiramisu cuối cùng vẫn perfect nguyên vẹn — chỉ có thằng em phải ngồi cách ly cuối bàn ăn phần sau cùng!',
    expansions: [
      { word: 'factory', note: 'Nơi làm hàng loạt → nhà máy' },
      { word: 'difficult', note: 'Dis + fact → thứ không dễ làm → khó' },
      { word: 'effective', note: 'Tạo ra được kết quả → hiệu quả' },
      { word: 'profit', note: 'Làm ra phần dôi thêm về phía trước → lợi nhuận' },
    ],
    miniTwist:
      'Phân biệt nhanh: affect (động từ — tác động lên ai/cái gì) còn effect (danh từ — kết quả/hiệu quả tạo ra).',
  },

  pos: {
    familyKey: 'pos',
    title: 'Buổi họp thứ Hai 30 phút',
    hook: 'Trong tiếng Anh, đề xuất, phản đối, phơi bày, trì hoãn và mục đích đều bắt đầu từ một hành động: ĐẶT.',
    rootIntro:
      'Propose, oppose, expose, postpone, compose, purpose. Cả sáu từ đều chung gốc Latinh POS / PON — nghĩa là đặt.',
    steps: [
      {
        stepNumber: 1,
        word: 'propose',
        formula: 'PRO + POSE',
        meaningVi: 'Đề xuất',
        sceneText:
          'Đầu buổi họp thứ Hai, bạn tự tin đặt bản kế hoạch mới ngay giữa bàn trước mặt cả nhóm. Pro là về phía trước, pose là đặt — đặt ý tưởng ra phía trước cho mọi người xem là propose.',
        exampleEn: 'I would like to propose a simpler plan for this month.',
        exampleVi: 'Tôi muốn đề xuất một kế hoạch gọn hơn cho tháng này.',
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
        exampleEn: 'At first, the manager strongly opposed our new budget.',
        exampleVi: 'Ban đầu, quản lý phản đối gay gắt ngân sách mới của chúng tôi.',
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
        exampleEn: 'The final slide exposed where the company was losing money.',
        exampleVi: 'Slide cuối đã phơi bày chỗ công ty đang thất thoát tiền.',
        mood: 'spotlight',
        imageUrl: '/stories/pos-3.jpg',
      },
      {
        stepNumber: 4,
        word: 'postpone',
        formula: 'POST + PONE',
        meaningVi: 'Trì hoãn',
        sceneText:
          'Thấy số liệu quá rõ, trưởng phòng đề nghị dời buổi chốt ngân sách sang tuần sau để kiểm tra kỹ thêm. Post là về sau, pone là đặt — đặt lùi lịch về phía sau là postpone.',
        exampleEn: 'Let us postpone the final decision until Friday morning.',
        exampleVi: 'Hãy dời quyết định cuối cùng sang sáng thứ Sáu.',
        mood: 'violet',
        imageUrl: '/stories/pos-4.jpg',
      },
      {
        stepNumber: 5,
        word: 'compose',
        formula: 'COM + POSE',
        meaningVi: 'Biên soạn / Cấu thành',
        sceneText:
          'Tối hôm đó bạn ở lại sắp xếp ghép từng mảnh ghi chú, biểu đồ và số liệu thành một bản kế hoạch hoàn chỉnh. Com là cùng nhau, pose là đặt — đặt ghép các phần lại với nhau là compose.',
        exampleEn: 'She stayed late to compose a clear summary for the team.',
        exampleVi: 'Cô ấy ở lại muộn để biên soạn bản tóm tắt rõ ràng cho nhóm.',
        mood: 'warm',
        imageUrl: '/stories/pos-5.jpg',
      },
      {
        stepNumber: 6,
        word: 'purpose',
        formula: 'PUR + POSE',
        meaningVi: 'Mục đích',
        sceneText:
          'Sáng thứ Sáu, bạn chỉ thẳng lên bảng mục tiêu phát sáng — tất cả đều đồng lòng vì cùng nhìn thấy mục đích chung. Pur (pro) là phía trước, pose là đặt — đích đến đặt phía trước để nhắm tới là purpose.',
        exampleEn: 'The main purpose of this meeting is to save time for everyone.',
        exampleVi: 'Mục đích chính của buổi họp này là tiết kiệm thời gian cho mọi người.',
        mood: 'mint',
        imageUrl: '/stories/pos-6.jpg',
      },
    ],
    twist:
      'Người oppose mạnh nhất hôm thứ Hai lại là người vỗ tay đầu tiên hôm thứ Sáu — vì họ đã nhìn thấy rõ purpose đằng sau số liệu được expose.',
    expansions: [
      { word: 'deposit', note: 'Đặt tiền xuống ngân hàng → đặt cọc, gửi tiền' },
      { word: 'position', note: 'Chỗ bạn đang được đặt vào → vị trí' },
      { word: 'positive', note: 'Được đặt vững chắc, rõ ràng → tích cực, chắc chắn' },
    ],
    miniTwist:
      'Nhớ cặp tiền tố siêu tiện: PRO (ra trước → propose), OB (ngược lại → oppose), EX (ra ngoài → expose), POST (lùi sau → postpone)!',
  },

  spect: {
    familyKey: 'spect',
    title: 'Ông hàng xóm 2 giờ sáng',
    hook: 'Trong tiếng Anh, tôn trọng, nghi ngờ, kiểm tra, trông đợi và góc nhìn đều là những cách NHÌN khác nhau.',
    rootIntro:
      'Respect, suspect, inspect, expect, perspective, spectator. Cả sáu từ đều mang gốc Latinh SPECT — nghĩa là nhìn.',
    steps: [
      {
        stepNumber: 1,
        word: 'respect',
        formula: 'RE + SPECT',
        meaningVi: 'Tôn trọng',
        sceneText:
          'Xóm bạn có một ông hàng xóm mới dọn về. Sáng đầu tiên, ông ấy quét sạch cả con hẻm. Bạn đi qua rồi còn phải ngoái lại nhìn. Re là lại, spect là nhìn — ngoái lại nhìn bằng sự nể phục là respect.',
        exampleEn: 'Everyone in the neighborhood respects his quiet kindness.',
        exampleVi: 'Mọi người trong xóm đều tôn trọng sự tử tế thầm lặng của ông ấy.',
        mood: 'warm',
        imageUrl: '/stories/spect-1.jpg',
      },
      {
        stepNumber: 2,
        word: 'suspect',
        formula: 'SUB + SPECT',
        meaningVi: 'Nghi ngờ',
        sceneText:
          '2 giờ sáng hôm sau, ông ấy lôi một cái bao đen to đùng ra khỏi nhà dưới trời mưa. Bạn thập thò dưới cửa sổ, hé mắt nhìn lên. Sub là từ bên dưới, spect là nhìn — nhìn lén dò xét là suspect.',
        exampleEn: 'At first, I suspected he was hiding something strange.',
        exampleVi: 'Lúc đầu tôi nghi ngờ ông ấy đang giấu thứ gì đó kỳ lạ.',
        mood: 'noir',
        imageUrl: '/stories/spect-2.jpg',
      },
      {
        stepNumber: 3,
        word: 'inspect',
        formula: 'IN + SPECT',
        meaningVi: 'Kiểm tra kỹ',
        sceneText:
          'Chịu hết nổi, bạn chạy ra mở miệng bao, cúi sát nhìn thẳng vào bên trong dưới ánh đèn đường. In là vào trong, spect là nhìn — nhìn sâu vào trong từng chi tiết là inspect.',
        exampleEn: 'I walked over to inspect what was inside the black bag.',
        exampleVi: 'Tôi bước tới kiểm tra kỹ xem bên trong chiếc bao đen có gì.',
        mood: 'spotlight',
        imageUrl: '/stories/spect-3.jpg',
      },
      {
        stepNumber: 4,
        word: 'expect',
        formula: 'EX + SPECT',
        meaningVi: 'Trông đợi',
        sceneText:
          'Hóa ra trong bao toàn chai nhựa và rác ông gom giúp cả xóm! Sáng hôm sau bạn đứng ngay cửa ngóng ra đầu hẻm chờ gặp ông để cảm ơn. Ex là ra ngoài, spect là nhìn — ngóng mắt ra ngoài chờ là expect.',
        exampleEn: 'I did not expect him to clean the whole alley every morning.',
        exampleVi: 'Tôi không ngờ ông ấy lại dọn cả con hẻm mỗi sáng như vậy.',
        mood: 'warm',
        imageUrl: '/stories/spect-4.jpg',
      },
      {
        stepNumber: 5,
        word: 'perspective',
        formula: 'PER + SPECT',
        meaningVi: 'Góc nhìn',
        sceneText:
          'Cùng một hành động cầm bao đen, nhưng khi nhìn xuyên suốt từ đêm sang sáng, góc nhìn của bạn đã đổi hoàn toàn. Per là xuyên qua, spect là nhìn — cách nhìn xuyên suốt sự việc là perspective.',
        exampleEn: 'Knowing the full story completely changed my perspective.',
        exampleVi: 'Biết rõ đầu đuôi câu chuyện đã thay đổi hoàn toàn góc nhìn của tôi.',
        mood: 'violet',
        imageUrl: '/stories/spect-5.jpg',
      },
      {
        stepNumber: 6,
        word: 'spectator',
        formula: 'SPECT + ATOR',
        meaningVi: 'Khán giả / Người chứng kiến',
        sceneText:
          'Hôm đó bạn xách chổi ra quét cùng ông, còn mấy cô chú hàng xóm ngồi uống trà đá bên lề làm khán giả vỗ tay rần rần. Spect là nhìn, -ator là người — người ngồi xem là spectator.',
        exampleEn: 'A few neighbors sat outside like cheerful spectators.',
        exampleVi: 'Vài người hàng xóm ngồi bên ngoài như những khán giả vui vẻ.',
        mood: 'mint',
        imageUrl: '/stories/spect-6.jpg',
      },
    ],
    twist:
      'Từ một sự hiểu lầm lúc 2 giờ sáng, bạn đi qua rồi lại ngoái lại nhìn một lần nữa — lần này là respect trọn vẹn hơn cả ban đầu.',
    expansions: [
      { word: 'prospect', note: 'Nhìn về phía trước → triển vọng' },
      { word: 'aspect', note: 'Khía cạnh nhìn thấy được → khía cạnh' },
      { word: 'specific', note: 'Nhìn rõ từng loại riêng → cụ thể' },
      { word: 'despise', note: 'De (xuống) + nhìn → nhìn xuống khinh thường' },
    ],
    miniTwist:
      'Một lần nhớ 6 từ: RE (nhìn lại), SUB (nhìn lén), IN (nhìn kỹ vào trong), EX (ngóng ra ngoài), PER (nhìn xuyên suốt), -ATOR (người ngồi nhìn)!',
  },
};
