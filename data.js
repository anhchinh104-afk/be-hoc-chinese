// Dữ liệu bài học cho bé. Thêm chủ đề mới bằng cách thêm một phần tử vào TOPICS.
// Mỗi từ: zh (chữ Hán), py (pinyin, mỗi âm tiết cách nhau một dấu cách, khớp với từng chữ),
// vi (nghĩa tiếng Việt), icon (emoji) hoặc color (mã màu).
const TOPICS = [
  {
    id: "animals", name: "Con vật", nameZh: "动物", icon: "🐶", bg: "#FFE5B4",
    words: [
      { zh: "狗", py: "gǒu", vi: "con chó", icon: "🐶" },
      { zh: "猫", py: "māo", vi: "con mèo", icon: "🐱" },
      { zh: "鸟", py: "niǎo", vi: "con chim", icon: "🐦" },
      { zh: "鱼", py: "yú", vi: "con cá", icon: "🐟" },
      { zh: "兔子", py: "tù zi", vi: "con thỏ", icon: "🐰" },
      { zh: "大象", py: "dà xiàng", vi: "con voi", icon: "🐘" },
      { zh: "猴子", py: "hóu zi", vi: "con khỉ", icon: "🐵" },
      { zh: "狮子", py: "shī zi", vi: "con sư tử", icon: "🦁" },
      { zh: "鸭子", py: "yā zi", vi: "con vịt", icon: "🦆" },
      { zh: "牛", py: "niú", vi: "con bò", icon: "🐮" },
      { zh: "猪", py: "zhū", vi: "con lợn", icon: "🐷" },
      { zh: "马", py: "mǎ", vi: "con ngựa", icon: "🐴" },
    ],
  },
  {
    id: "fruits", name: "Trái cây", nameZh: "水果", icon: "🍎", bg: "#FFD6D6",
    words: [
      { zh: "苹果", py: "píng guǒ", vi: "quả táo", icon: "🍎" },
      { zh: "香蕉", py: "xiāng jiāo", vi: "quả chuối", icon: "🍌" },
      { zh: "橙子", py: "chéng zi", vi: "quả cam", icon: "🍊" },
      { zh: "葡萄", py: "pú tao", vi: "quả nho", icon: "🍇" },
      { zh: "西瓜", py: "xī guā", vi: "quả dưa hấu", icon: "🍉" },
      { zh: "草莓", py: "cǎo méi", vi: "quả dâu tây", icon: "🍓" },
      { zh: "菠萝", py: "bō luó", vi: "quả dứa", icon: "🍍" },
      { zh: "芒果", py: "máng guǒ", vi: "quả xoài", icon: "🥭" },
      { zh: "柠檬", py: "níng méng", vi: "quả chanh", icon: "🍋" },
      { zh: "樱桃", py: "yīng táo", vi: "quả anh đào", icon: "🍒" },
    ],
  },
  {
    id: "colors", name: "Màu sắc", nameZh: "颜色", icon: "🎨", bg: "#E0D4FF",
    words: [
      { zh: "红色", py: "hóng sè", vi: "màu đỏ", color: "#EF4444" },
      { zh: "蓝色", py: "lán sè", vi: "màu xanh dương", color: "#3B82F6" },
      { zh: "绿色", py: "lǜ sè", vi: "màu xanh lá", color: "#22C55E" },
      { zh: "黄色", py: "huáng sè", vi: "màu vàng", color: "#FACC15" },
      { zh: "橙色", py: "chéng sè", vi: "màu cam", color: "#F97316" },
      { zh: "紫色", py: "zǐ sè", vi: "màu tím", color: "#A855F7" },
      { zh: "粉色", py: "fěn sè", vi: "màu hồng", color: "#F472B6" },
      { zh: "黑色", py: "hēi sè", vi: "màu đen", color: "#111827" },
      { zh: "白色", py: "bái sè", vi: "màu trắng", color: "#FFFFFF" },
      { zh: "棕色", py: "zōng sè", vi: "màu nâu", color: "#92400E" },
    ],
  },
  {
    id: "numbers", name: "Số đếm", nameZh: "数字", icon: "🔢", bg: "#D4F1FF",
    words: [
      { zh: "一", py: "yī", vi: "số một", icon: "1️⃣" },
      { zh: "二", py: "èr", vi: "số hai", icon: "2️⃣" },
      { zh: "三", py: "sān", vi: "số ba", icon: "3️⃣" },
      { zh: "四", py: "sì", vi: "số bốn", icon: "4️⃣" },
      { zh: "五", py: "wǔ", vi: "số năm", icon: "5️⃣" },
      { zh: "六", py: "liù", vi: "số sáu", icon: "6️⃣" },
      { zh: "七", py: "qī", vi: "số bảy", icon: "7️⃣" },
      { zh: "八", py: "bā", vi: "số tám", icon: "8️⃣" },
      { zh: "九", py: "jiǔ", vi: "số chín", icon: "9️⃣" },
      { zh: "十", py: "shí", vi: "số mười", icon: "🔟" },
    ],
  },
  {
    id: "family", name: "Gia đình", nameZh: "家人", icon: "👨‍👩‍👧", bg: "#FFE9C7",
    words: [
      { zh: "爸爸", py: "bà ba", vi: "bố", icon: "👨" },
      { zh: "妈妈", py: "mā ma", vi: "mẹ", icon: "👩" },
      { zh: "哥哥", py: "gē ge", vi: "anh trai", icon: "👦" },
      { zh: "姐姐", py: "jiě jie", vi: "chị gái", icon: "👧" },
      { zh: "弟弟", py: "dì di", vi: "em trai", icon: "🧒" },
      { zh: "宝宝", py: "bǎo bao", vi: "em bé", icon: "👶" },
      { zh: "爷爷", py: "yé ye", vi: "ông nội", icon: "👴" },
      { zh: "奶奶", py: "nǎi nai", vi: "bà nội", icon: "👵" },
    ],
  },
  {
    id: "body", name: "Cơ thể", nameZh: "身体", icon: "👀", bg: "#D6FFE0",
    words: [
      { zh: "眼睛", py: "yǎn jing", vi: "con mắt", icon: "👁️" },
      { zh: "耳朵", py: "ěr duo", vi: "cái tai", icon: "👂" },
      { zh: "鼻子", py: "bí zi", vi: "cái mũi", icon: "👃" },
      { zh: "嘴巴", py: "zuǐ ba", vi: "cái miệng", icon: "👄" },
      { zh: "手", py: "shǒu", vi: "bàn tay", icon: "✋" },
      { zh: "脚", py: "jiǎo", vi: "bàn chân", icon: "🦶" },
      { zh: "腿", py: "tuǐ", vi: "cái chân", icon: "🦵" },
      { zh: "牙齿", py: "yá chǐ", vi: "cái răng", icon: "🦷" },
    ],
  },
  {
    id: "school", name: "Đồ dùng học tập", nameZh: "文具", icon: "✏️", bg: "#FFF5C2",
    words: [
      { zh: "铅笔", py: "qiān bǐ", vi: "bút chì", icon: "✏️" },
      { zh: "书", py: "shū", vi: "quyển sách", icon: "📕" },
      { zh: "书包", py: "shū bāo", vi: "cặp sách", icon: "🎒" },
      { zh: "尺子", py: "chǐ zi", vi: "thước kẻ", icon: "📏" },
      { zh: "剪刀", py: "jiǎn dāo", vi: "cái kéo", icon: "✂️" },
      { zh: "蜡笔", py: "là bǐ", vi: "bút sáp màu", icon: "🖍️" },
      { zh: "时钟", py: "shí zhōng", vi: "đồng hồ", icon: "⏰" },
      { zh: "电脑", py: "diàn nǎo", vi: "máy tính", icon: "💻" },
    ],
  },
  {
    id: "food", name: "Đồ ăn", nameZh: "食物", icon: "🍕", bg: "#FFE0F0",
    words: [
      { zh: "面包", py: "miàn bāo", vi: "bánh mì", icon: "🍞" },
      { zh: "米饭", py: "mǐ fàn", vi: "cơm", icon: "🍚" },
      { zh: "鸡蛋", py: "jī dàn", vi: "quả trứng", icon: "🥚" },
      { zh: "牛奶", py: "niú nǎi", vi: "sữa", icon: "🥛" },
      { zh: "蛋糕", py: "dàn gāo", vi: "bánh ngọt", icon: "🍰" },
      { zh: "饺子", py: "jiǎo zi", vi: "sủi cảo", icon: "🥟" },
      { zh: "冰淇淋", py: "bīng qí lín", vi: "kem", icon: "🍦" },
      { zh: "水", py: "shuǐ", vi: "nước", icon: "💧" },
    ],
  },
];

// ---------- Pinyin ----------
const TONES = [
  { mark: "ā", n: 1, name: "Thanh 1", how: "Cao và đều, giữ giọng ngang", like: "giống thanh ngang nhưng cao hơn", zh: "妈", py: "mā", vi: "mẹ", path: "M10 12 L90 12" },
  { mark: "á", n: 2, name: "Thanh 2", how: "Từ giữa đi lên cao", like: "gần giống dấu sắc", zh: "麻", py: "má", vi: "cây gai", path: "M10 50 L90 12" },
  { mark: "ǎ", n: 3, name: "Thanh 3", how: "Xuống thấp rồi lên", like: "gần giống dấu hỏi", zh: "马", py: "mǎ", vi: "con ngựa", path: "M10 35 Q45 85 90 25" },
  { mark: "à", n: 4, name: "Thanh 4", how: "Từ cao xuống thấp, dứt khoát", like: "giữa dấu huyền và dấu nặng", zh: "骂", py: "mà", vi: "mắng", path: "M10 12 L90 80" },
  { mark: "a", n: 0, name: "Thanh nhẹ", how: "Đọc nhẹ và ngắn", like: "như không dấu, đọc lướt", zh: "吗", py: "ma", vi: "(từ để hỏi)", path: "" },
];
// Thanh mẫu (phụ âm đầu) và vận mẫu (vần), mỗi mục kèm một chữ ví dụ để máy đọc
const INITIALS = [
  ["b", "爸", "bà"], ["p", "怕", "pà"], ["m", "妈", "mā"], ["f", "飞", "fēi"],
  ["d", "大", "dà"], ["t", "他", "tā"], ["n", "你", "nǐ"], ["l", "来", "lái"],
  ["g", "哥", "gē"], ["k", "看", "kàn"], ["h", "好", "hǎo"],
  ["j", "鸡", "jī"], ["q", "七", "qī"], ["x", "西", "xī"],
  ["zh", "知", "zhī"], ["ch", "吃", "chī"], ["sh", "十", "shí"], ["r", "日", "rì"],
  ["z", "字", "zì"], ["c", "菜", "cài"], ["s", "四", "sì"],
];
const FINALS = [
  ["a", "啊", "ā"], ["o", "我", "wǒ"], ["e", "饿", "è"], ["i", "一", "yī"], ["u", "五", "wǔ"], ["ü", "鱼", "yú"],
  ["ai", "爱", "ài"], ["ei", "黑", "hēi"], ["ao", "好", "hǎo"], ["ou", "狗", "gǒu"],
  ["an", "安", "ān"], ["en", "门", "mén"], ["ang", "忙", "máng"], ["eng", "冷", "lěng"], ["ong", "红", "hóng"],
  ["ia", "家", "jiā"], ["ie", "谢", "xiè"], ["iao", "小", "xiǎo"], ["iu", "六", "liù"],
  ["ian", "天", "tiān"], ["in", "音", "yīn"], ["iang", "想", "xiǎng"], ["ing", "听", "tīng"],
  ["ua", "花", "huā"], ["uo", "多", "duō"], ["uai", "快", "kuài"], ["ui", "水", "shuǐ"], ["uan", "饭", "fàn"],
  ["un", "春", "chūn"], ["uang", "黄", "huáng"], ["üe", "月", "yuè"], ["ün", "云", "yún"],
];
// Bộ chữ cùng âm, khác thanh: dùng cho trò "Nghe và chọn thanh điệu"
const TONE_SETS = [
  { zh: "妈麻马骂", py: ["mā", "má", "mǎ", "mà"] },
  { zh: "八拔把爸", py: ["bā", "bá", "bǎ", "bà"] },
  { zh: "衣姨椅意", py: ["yī", "yí", "yǐ", "yì"] },
  { zh: "汤糖躺烫", py: ["tāng", "táng", "tǎng", "tàng"] },
  { zh: "书熟鼠树", py: ["shū", "shú", "shǔ", "shù"] },
  { zh: "通同桶痛", py: ["tōng", "tóng", "tǒng", "tòng"] },
  { zh: "吃池尺翅", py: ["chī", "chí", "chǐ", "chì"] },
  { zh: "出除楚处", py: ["chū", "chú", "chǔ", "chù"] },
  { zh: "鸡急几记", py: ["jī", "jí", "jǐ", "jì"] },
  { zh: "汪王网忘", py: ["wāng", "wáng", "wǎng", "wàng"] },
];

// ---------- Luyện viết chữ ----------
// Quy tắc bút thuận: thứ tự viết các nét
const STROKE_RULES = [
  { rule: "Ngang trước, sổ sau", zh: "十" },
  { rule: "Phẩy trước, mác sau", zh: "人" },
  { rule: "Trên trước, dưới sau", zh: "三" },
  { rule: "Trái trước, phải sau", zh: "什" },
  { rule: "Ngoài trước, trong sau", zh: "月" },
  { rule: "Vào nhà rồi đóng cửa", zh: "日" },
  { rule: "Giữa trước, hai bên sau", zh: "小" },
];
// Nhóm chữ để luyện viết. Mỗi chữ: [chữ, pinyin, nghĩa]
const WRITE_SETS = [
  {
    id: "num", name: "Chữ số", icon: "🔢", chars: [
      ["一", "yī", "một"], ["二", "èr", "hai"], ["三", "sān", "ba"], ["四", "sì", "bốn"], ["五", "wǔ", "năm"],
      ["六", "liù", "sáu"], ["七", "qī", "bảy"], ["八", "bā", "tám"], ["九", "jiǔ", "chín"], ["十", "shí", "mười"],
      ["百", "bǎi", "trăm"], ["千", "qiān", "nghìn"],
    ],
  },
  {
    id: "pic", name: "Chữ tượng hình dễ viết", icon: "🌄", chars: [
      ["人", "rén", "người"], ["口", "kǒu", "miệng"], ["日", "rì", "mặt trời, ngày"], ["月", "yuè", "mặt trăng, tháng"],
      ["山", "shān", "núi"], ["水", "shuǐ", "nước"], ["火", "huǒ", "lửa"], ["木", "mù", "cây, gỗ"],
      ["土", "tǔ", "đất"], ["田", "tián", "ruộng"], ["目", "mù", "mắt"], ["手", "shǒu", "tay"],
      ["心", "xīn", "tim"], ["女", "nǚ", "nữ, con gái"], ["子", "zǐ", "con"], ["门", "mén", "cửa"],
      ["大", "dà", "to, lớn"], ["小", "xiǎo", "nhỏ"], ["上", "shàng", "trên"], ["下", "xià", "dưới"],
      ["中", "zhōng", "giữa"], ["天", "tiān", "trời, ngày"],
    ],
  },
  {
    id: "common", name: "Chữ thường dùng", icon: "⭐", chars: [
      ["我", "wǒ", "tôi"], ["你", "nǐ", "bạn"], ["他", "tā", "anh ấy"], ["她", "tā", "cô ấy"],
      ["们", "men", "(số nhiều)"], ["好", "hǎo", "tốt, khỏe"], ["是", "shì", "là"], ["不", "bù", "không"],
      ["的", "de", "của"], ["有", "yǒu", "có"], ["在", "zài", "ở"], ["爱", "ài", "yêu"],
      ["家", "jiā", "nhà"], ["学", "xué", "học"], ["生", "shēng", "sinh"], ["老", "lǎo", "già, cũ"],
      ["师", "shī", "thầy"], ["朋", "péng", "bạn (bằng hữu)"], ["友", "yǒu", "bạn (hữu)"], ["什", "shén", "gì (什么)"],
      ["么", "me", "gì (什么)"], ["很", "hěn", "rất"], ["也", "yě", "cũng"], ["这", "zhè", "này"],
    ],
  },
  {
    id: "talk", name: "Chữ giao tiếp", icon: "🗣️", chars: [
      ["谢", "xiè", "cảm ơn"], ["见", "jiàn", "gặp"], ["再", "zài", "lại"], ["早", "zǎo", "sớm, buổi sáng"],
      ["叫", "jiào", "gọi, tên là"], ["名", "míng", "tên"], ["字", "zì", "chữ"], ["国", "guó", "nước"],
      ["吃", "chī", "ăn"], ["喝", "hē", "uống"], ["菜", "cài", "món ăn, rau"], ["要", "yào", "muốn"],
      ["茶", "chá", "trà"], ["饭", "fàn", "cơm"], ["钱", "qián", "tiền"], ["买", "mǎi", "mua"],
      ["卖", "mài", "bán"], ["多", "duō", "nhiều"], ["少", "shǎo", "ít"], ["贵", "guì", "đắt"],
      ["走", "zǒu", "đi bộ"], ["左", "zuǒ", "trái"], ["右", "yòu", "phải"], ["前", "qián", "phía trước"],
      ["路", "lù", "đường"], ["去", "qù", "đi (đến)"], ["车", "chē", "xe"], ["机", "jī", "máy"],
      ["场", "chǎng", "bãi, sân"], ["房", "fáng", "phòng"], ["间", "jiān", "gian"], ["住", "zhù", "ở, trọ"],
      ["点", "diǎn", "giờ, điểm"], ["今", "jīn", "nay"], ["星", "xīng", "sao"], ["期", "qī", "kỳ"],
      ["看", "kàn", "xem, nhìn"], ["说", "shuō", "nói"],
    ],
  },
];
