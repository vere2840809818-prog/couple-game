export const GAME_LIST = [
  {
    id: 'guessSong',
    title: '听词猜歌游戏',
    subtitle: '播放前奏盲猜歌名，抢答赢积分！',
    emoji: '🎵',
    badge: '+1分/首',
    gradient: 'linear-gradient(135deg, #FFE0EA 0%, #FFF3B0 100%)',
    accent: '#FF6B93'
  },
  {
    id: 'sweetTalk',
    title: '情话大挑战',
    subtitle: '轮流输出甜蜜情话，谁先破防受惩罚~',
    emoji: '💘',
    badge: '+2分/局',
    gradient: 'linear-gradient(135deg, #FFD6E8 0%, #E7D5FF 100%)',
    accent: '#E84A86'
  },
  {
    id: 'dressUp',
    title: '变装小游戏',
    subtitle: '抽取主题盲盒，给对方搭配Q版神仙穿搭！',
    emoji: '👗',
    badge: '+2分/局',
    gradient: 'linear-gradient(135deg, #D9F3FF 0%, #FFE4EE 100%)',
    accent: '#4FA3E3'
  },
  {
    id: 'diceTruth',
    title: '掷骰子真心话',
    subtitle: '骰子比大小决定提问官，191题超走心盲盒',
    emoji: '🎲',
    badge: '+1分/局',
    gradient: 'linear-gradient(135deg, #D8FCEB 0%, #E0E7FF 100%)',
    accent: '#2BB673'
  }
];

export const MUSIC_PRESETS = [
  { key: 'hot_cn', label: '华语热歌榜', emoji: '🔥', desc: '经典传唱热门金曲' },
  { key: 'jay_chou', label: '周杰伦专场', emoji: '🎹', desc: '青春里的每一首歌' },
  { key: 'jj_lin', label: '林俊杰专场', emoji: '🎧', desc: '行走的CD浪漫合集' },
  { key: 'eason', label: '陈奕迅专场', emoji: '🎤', desc: 'KTV必点情感金曲' },
  { key: 'sweet_love', label: '甜甜恋爱歌', emoji: '🍓', desc: '小甜歌专属歌单' },
  { key: 'gem_mayday', label: '邓紫棋&五月天', emoji: '🌟', desc: '热血与深情并存' },
  { key: 'douyin_pop', label: '流行热歌库', emoji: '🎶', desc: '洗脑旋律一听就懂' },
  { key: 'western_pop', label: '欧美流行风', emoji: '🌍', desc: '全球大热前奏试听' }
];

export const SWEET_TALK_CATEGORIES = [
  { key: 'random', label: '随机盲盒', emoji: '🎁' },
  { key: 'cheesy', label: '土味情话', emoji: '🍯' },
  { key: 'romantic', label: '深情纯爱', emoji: '💌' },
  { key: 'bossy', label: '霸总撩人', emoji: '😎' },
  { key: 'cute', label: '可爱撒娇', emoji: '🍓' }
];

export const SWEET_TALK_INSPIRATIONS = {
  cheesy: [
    '你知道你和星星有什么区别吗？星星在天上，你在我心里。',
    '我最近有点缺铁，医生说多吃点你的醋就好了。',
    '你猜我想吃什么？痴痴地望着你。',
    '今天风好大，我好怕被吹走……除非你抱紧我。',
    '我觉得你今天有点怪，怪好看的。',
    '你是什么血型？你是我的理想型。',
    '别人都祝你快乐，我只愿你每次想起我都在笑。',
    '我抓了一把糖果，问我想分你几颗？其实你就是最甜的那颗。',
    '每次熬夜我都在想：为什么月亮还不睡？原来它也在看你。',
    '你知道我为什么总是输给你吗？因为我根本没想过赢你。'
  ],
  romantic: [
    '异地只是地图上的距离，我心里每天都在和你见面。',
    '别人问我未来想过怎样的生活，我脑海里只有你的名字。',
    '如果思念有声音，那你耳边一定每天都在放我的告白。',
    '见不到你的日子里，我把每一天都当成见面的倒计时。',
    '世界很大，但我偏偏只对你一个人毫无保留地心动。',
    '我想把所有温柔都攒起来，等下一次见面一次性还给你。',
    '就算隔着屏幕，你笑起来的样子依然是我一天里最亮的时刻。',
    '我喜欢你，不是一时兴起，是认认真真想走很久很久。',
    '不管今天有多累，听见你的声音就好像被充电满格了。',
    '你不用变得多完美，在我这里你永远是偏爱的第一顺位。'
  ],
  bossy: [
    '记住，你的小脾气只能冲我发，别人不配接。',
    '不许乱熬夜了，明天我还要查收一个精神满满的你。',
    '别跟别人客气，你的底气我来给你兜底。',
    '今晚的月亮归你，你归我，没得商量。',
    '不管你在哪儿，只要需要我，我随时站你这边。',
    '你的心愿清单不用省着写，我一件一件慢慢给你实现。',
    '输了游戏别哭，过来让我抱一下就算抵消。',
    '不要说自己不够好，我挑的人还能差到哪去？',
    '不许偷偷难过不告诉我，你的情绪我有优先知情权。',
    '今天开始，所有好听的情话只能对我一个人练。'
  ],
  cute: [
    '宝宝今天有没有想我呀？我有超——级想你！',
    '呜呜呜屏幕太硬了，根本亲不到你的脸颊！',
    '人家今天乖乖的，是不是应该奖励一个云抱抱？',
    '我是你的小挂件，不许把我弄丢哦~',
    '不听不听，今天就要你用夹子音夸我一句可爱！',
    '给你比个大大的爱心，接住不准掉地上！',
    '今天风吹得我好冷，需要你的语音哄哄才能暖起来。',
    '哼，你要是再不理我，我就要变成小团子滚进你怀里啦！',
    '偷偷告诉你一个小秘密：我刚才又看了一遍你的照片。',
    '快说我是全宇宙最可爱的小宝贝，三秒倒计时开始！'
  ]
};

export const SWEET_TALK_PUNISHMENTS = [
  '用超甜夹子音对镜头/语音连喊三声“宝贝我错了” 🎀',
  '清唱两句甜蜜情歌给对方听 🎤',
  '立刻发一张现场搞怪自拍或鬼脸表情包 😜',
  '一口气夸出对方 5 个闪光点（不能卡壳！） ✨',
  '用最深情的语气朗读一条刚才的情话 💌',
  '录一段 10 秒专属晚安/早安语音给对方收藏 🌙',
  '比一个超级夸张的大爱心定格 5 秒让对方截图 📸',
  '在微信把对方备注临时改成“宇宙最可爱大王”1小时 👑',
  '用三句话夸夸今天对方的穿搭或颜值 💖',
  '下次见面时必须无条件请对方喝一杯最爱的奶茶 🧋',
  '学一个小动物叫两声（小猫/小狗任选） 🐱',
  '闭眼对对方说出最想一起去旅行的城市和理由 ✈️',
  '在聊天框连发 5 个最可爱的表情包表白 🐻',
  '答应对方今天内主动分享 3 张日常随手拍 📷',
  '认认真真说一句“谢谢你一直陪着我” 🫶'
];

export const DRESSUP_THEMES = [
  { id: 't1', title: '草莓周末约会', desc: '粉嫩甜美、拍照超上镜的梦幻约会风', tag: '甜美约会' },
  { id: 't2', title: '复古港风电影', desc: '胶片质感、有点酷又有点慵懒的街头魅力', tag: '复古质感' },
  { id: 't3', title: '软萌睡衣派对', desc: '宅家连麦也要可可爱爱，毛茸茸最治愈', tag: '居家萌系' },
  { id: 't4', title: '甜酷街头潮人', desc: '酷飒外套+俏皮配饰，反差感拉满', tag: '街头酷妹' },
  { id: 't5', title: '日系校园初恋', desc: '青春百褶裙/卫衣，像操场微风一样心动', tag: '青春校园' },
  { id: 't6', title: '海边落日度假', desc: '橘子海与草帽风，准备一起看日落啦', tag: '度假海风' },
  { id: 't7', title: '霸总职场反差', desc: '正经西装背心搭个萌萌发饰，反差绝了', tag: '反差萌' },
  { id: 't8', title: '冬日热红酒之夜', desc: '毛衣围巾暖呼呼，和喜欢的人过冬天', tag: '温暖冬日' },
  { id: 't9', title: '游乐园奇幻夜', desc: '戴上猫耳和魔杖，当一晚上的童话主角', tag: '童话梦幻' },
  { id: 't10', title: '咖啡馆文艺下午茶', desc: '贝雷帽配针织衫，静静聊一下午的天', tag: '温柔文艺' },
  { id: 't11', title: '夜市吃货大作战', desc: '轻便又俏皮，手里必须端着奶茶！', tag: '元气逛吃' },
  { id: 't12', title: '星光音乐节', desc: '亮眼发色加墨镜，全场最靓的情侣CP', tag: '闪耀舞台' }
];

export const DRESSUP_CATALOG = {
  skin: [
    { id: 'fair', label: '奶油白', color: '#FFE8DC' },
    { id: 'peach', label: '蜜桃粉', color: '#FFDCC8' },
    { id: 'warm', label: '暖麦色', color: '#F2C5A0' },
    { id: 'tan', label: '焦糖麦', color: '#DFAB82' }
  ],
  hairColor: [
    { id: 'espresso', label: '焦糖黑', color: '#3B2B2B' },
    { id: 'chestnut', label: '栗子棕', color: '#7B4B3A' },
    { id: 'milktea', label: '奶茶亚麻', color: '#C89B74' },
    { id: 'sakura', label: '樱花粉', color: '#F99BB8' },
    { id: 'lavender', label: '香芋紫', color: '#B49AE8' },
    { id: 'sky', label: '雾霾蓝', color: '#74B2E8' },
    { id: 'gold', label: '蜜糖金', color: '#F0C265' }
  ],
  hair: [
    { id: 'short_fluffy', label: '蓬松短发', emoji: '🧑' },
    { id: 'bob', label: '初恋波波头', emoji: '👧' },
    { id: 'long_straight', label: '温柔黑长直', emoji: '👩' },
    { id: 'twin_tails', label: '元气双马尾', emoji: '🎀' },
    { id: 'high_ponytail', label: '活力高马尾', emoji: '✨' },
    { id: 'wavy_long', label: '浪漫大波浪', emoji: '🌊' },
    { id: 'buns', label: '可爱丸子头', emoji: '🍡' },
    { id: 'wolf_cut', label: '日系碎盖', emoji: '🎸' }
  ],
  expression: [
    { id: 'sparkly', label: '星星眼心动', emoji: '🤩' },
    { id: 'shy', label: '害羞红脸颊', emoji: '😳' },
    { id: 'wink', label: '俏皮Wink', emoji: '😉' },
    { id: 'happy', label: '元气大笑', emoji: '😄' },
    { id: 'pout', label: '傲娇嘟嘟嘴', emoji: '😤' },
    { id: 'cool', label: '高冷酷表情', emoji: '😏' },
    { id: 'sleepy', label: '软萌困困眼', emoji: '🥱' },
    { id: 'kiss', label: '飞吻比心', emoji: '😘' }
  ],
  top: [
    { id: 'strawberry_hoodie', label: '草莓连帽卫衣', emoji: '🍓', color: '#FF9BB6' },
    { id: 'knit_cardigan', label: '奶油针织开衫', emoji: '🧶', color: '#FFE8B6' },
    { id: 'leather_jacket', label: '甜酷皮衣夹克', emoji: '🖤', color: '#3F4452' },
    { id: 'sailor_uniform', label: '学院水手服', emoji: '⛵', color: '#639CD9' },
    { id: 'floral_dress', label: '碎花连衣裙', emoji: '🌼', color: '#FFC3D8', isDress: true },
    { id: 'princess_dress', label: '蓬蓬小礼服', emoji: '👑', color: '#D7B9FF', isDress: true },
    { id: 'retro_shirt', label: '港风花衬衫', emoji: '🌴', color: '#FF9F68' },
    { id: 'striped_tee', label: '海魂条纹T恤', emoji: '👕', color: '#6EC5E9' },
    { id: 'blazer', label: '小香风西装', emoji: '💼', color: '#8A80B8' },
    { id: 'pajama_top', label: '云朵睡衣上衣', emoji: '☁️', color: '#BFE6FF' }
  ],
  bottom: [
    { id: 'pleated_skirt', label: '百褶短裙', emoji: '🩰', color: '#FF7FA8' },
    { id: 'baggy_jeans', label: '浅蓝阔腿牛仔', emoji: '👖', color: '#78A6E0' },
    { id: 'cargo_pants', label: '潮酷工装裤', emoji: '🥾', color: '#5F6D61' },
    { id: 'tulle_skirt', label: '梦幻纱裙', emoji: '✨', color: '#F3C6FF' },
    { id: 'shorts', label: '元气牛仔短裤', emoji: '🩳', color: '#6B99D6' },
    { id: 'overalls', label: '奶酷背带裤', emoji: '🐻', color: '#8EB5E6' },
    { id: 'slacks', label: '垂感西装裤', emoji: '🖤', color: '#3E4250' },
    { id: 'pajama_pants', label: '格纹家居裤', emoji: '🛏️', color: '#AEDBFF' }
  ],
  shoes: [
    { id: 'sneakers', label: '厚底小白鞋', emoji: '👟', color: '#FFFFFF' },
    { id: 'mary_janes', label: '漆皮玛丽珍', emoji: '👠', color: '#E8537B' },
    { id: 'boots', label: '马丁小黑靴', emoji: '🥾', color: '#3A3B42' },
    { id: 'slippers', label: '毛绒熊熊拖鞋', emoji: '🧸', color: '#F5BA86' },
    { id: 'loafers', label: '复古小皮鞋', emoji: '👞', color: '#754C39' },
    { id: 'sandals', label: '沙滩凉鞋', emoji: '🩴', color: '#FFD27D' }
  ],
  accessory: [
    { id: 'none', label: '无配饰', emoji: '🚫' },
    { id: 'cat_ears', label: '毛绒猫耳朵', emoji: '🐱' },
    { id: 'beret', label: '画家贝雷帽', emoji: '🎨' },
    { id: 'bow_clip', label: '大蝴蝶结发卡', emoji: '🎀' },
    { id: 'cap', label: '街头鸭舌帽', emoji: '🧢' },
    { id: 'crown', label: '闪亮小皇冠', emoji: '👑' },
    { id: 'heart_glasses', label: '爱心墨镜', emoji: '🕶️' },
    { id: 'round_glasses', label: '文艺金丝眼镜', emoji: '🤓' },
    { id: 'scarf', label: '暖暖格纹围巾', emoji: '🧣' }
  ],
  prop: [
    { id: 'none', label: '空手摆Pose', emoji: '✌️' },
    { id: 'milktea', label: '全糖珍珠奶茶', emoji: '🧋' },
    { id: 'bouquet', label: '浪漫粉玫瑰花束', emoji: '💐' },
    { id: 'teddy', label: '抱抱泰迪熊', emoji: '🧸' },
    { id: 'camera', label: '复古拍立得', emoji: '📷' },
    { id: 'wand', label: '星星魔法棒', emoji: '🪄' },
    { id: 'balloon', label: '心动红气球', emoji: '🎈' }
  ],
  background: [
    { id: 'sakura', label: '樱花微风公园', emoji: '🌸' },
    { id: 'starry', label: '梦幻星空天台', emoji: '🌌' },
    { id: 'cafe', label: '暖灯咖啡馆', emoji: '☕' },
    { id: 'sunset', label: '橘子海落日', emoji: '🌅' },
    { id: 'bedroom', label: '草莓奶油卧室', emoji: '🛏️' },
    { id: 'neon', label: '赛博霓虹夜市', emoji: '🎡' }
  ]
};

export const RATING_TAGS = [
  '心动满分💘',
  '审美天花板✨',
  '可爱到犯规🎀',
  '反差萌炸裂🔥',
  '抽象但好笑😂',
  '想立刻穿同款👗'
];

export const WISH_TAGS = [
  '见面兑现',
  '线上福利',
  '美食投喂',
  '浪漫惊喜',
  '语音哄睡',
  '游戏陪玩'
];
