// فهرس التطبيقات العامة: الاسم والقسم والنبذة ومستودعات كل تطبيق.
// المستودع العام الجديد يظهر تلقائيًا في قسم «جديد». لا تُذكر هنا المستودعات الخاصة.
// repos: [اسم المستودع، دوره، وصفه]  —  الأدوار: android | web | ios | support
export const OWNER = 'aszs111';
export const HIDE = ['allapp-web', 'Thkra', 'masarios'];
export const CATS = ['قرآن وذكر', 'علم وبحث', 'ملاحة وطبيعة', 'أسرة وأنساب', 'أدوات', 'صفحات كلود'];
export const APPS = [
  { id: 'mathani', name: 'مثاني', cat: 0, blurb: 'مصحف بتمرير عمودي متصل وتمرير تلقائي، مع التلاوة وتفسير السعدي ومعاني الكلمات من «السراج في بيان غريب القرآن».', repos: [['quran-web', 'web', 'النسخة العربية'], ['quran-web-en', 'web', 'متعددة اللغات'], ['quran-web-rd', 'web', 'مجالس الإقراء'], ['quran-web-rd-idn', 'web', 'مجالس الإقراء – إندونيسيا'], ['mathani-server', 'support', 'السيرفر']] },
  { id: 'taahud', name: 'تعاهُد', cat: 0, blurb: 'تسميع القرآن بالصوت مع كشف الأخطاء، وحفظ ومراجعة وأوراد وإحصاءات.', repos: [['taahud-web', 'web']] },
  { id: 'subha', name: 'سُبحة', cat: 0, blurb: 'مسبحة للذكر بخرز واقعي يسقط بالسحب مع صوته، وأذكار لكل منها عدده وخطته.', repos: [['subha', 'android'], ['subha-web', 'web']] },
  { id: 'sakina', name: 'سكينة', cat: 0, blurb: 'مواقيت الصلاة في أي مكان، وتنبيهات وويدجت وسهم القبلة، وصمت تلقائي عند دخول المسجد.', repos: [['sakina', 'android'], ['sakina_web-sakina', 'web']] },
  { id: 'seer', name: 'مقروءات', cat: 1, blurb: 'جرد وتكنيش: قراءة كتب التراث قراءة متصلة، وجمع موضوعاتها، والمقارنة بينها، وأولها «سير أعلام النبلاء».', repos: [['seer', 'web']] },
  { id: 'kunnasha', name: 'كُنّاشة', cat: 1, blurb: 'دفتر بحثي يجمع المصادر ويحررها ويعدها صوتًا وكتابًا.', repos: [['aszs111-kunnasha-web', 'web']] },
  { id: 'tafrigh', name: 'تفريغ', cat: 1, blurb: 'تفريغ المحاضرات والخطب واللقاءات نصًا أثناء التسجيل، مع التشكيل والتنسيق وحفظ كلام المتكلم بحروفه.', repos: [['tafrigh', 'web']] },
  { id: 'hasad', name: 'حصاد', cat: 1, blurb: 'يجمع ملفات قناة تيليجرام على الجوال ويسميها ويرتبها ويبحث فيها.', repos: [['hasad', 'android']] },
  { id: 'masar', name: 'مسار', cat: 2, blurb: 'ملاحة عربية دون إنترنت: خرائط وحساب طريق وتوجيه صوتي ووضع للبر.', repos: [['masar-web', 'web'], ['masar-packs', 'support', 'حزم الترجمة والصوت']] },
  { id: 'ground', name: 'راقب الأرض', cat: 2, blurb: 'كرة أرضية ثلاثية الأبعاد ببيانات حية: الطائرات والأقمار والزلازل والطقس، من مشروع God’s Eye View المفتوح.', repos: [['Watch-the-ground', 'support', 'النشر على السيرفر']], web: ['http://77.216.214.206:4173'] },
  { id: 'osr', name: 'أُسَر', cat: 3, blurb: 'أنساب الأسر النجدية من كتب الأنساب والتراجم، مع المقارنة بينها ورصد الاختلاف.', repos: [['osr', 'web']], claude: [['نسخة كلود', 'https://claude.ai/artifact/YRLAi36XxLAh1WN4f5Bu5Q']] },
  { id: 'osrati', name: 'أسرتي', cat: 3, blurb: 'شجرة أسرة آل زامل التفاعلية، محمية بكلمة مرور.', repos: [['zamilinfo', 'web']], claude: [['نسخة كلود', 'https://claude.ai/artifact/B5zv93kvgTuWZg2ki2esEj']] },
  { id: 'durj', name: 'دُرج', cat: 4, blurb: 'مدير ملفات: كشف المكررات، ونقل بين الأجهزة، وصحة الجوال وأمانه، وبحث ذكي.', repos: [['durj', 'android']] },
  { id: 'carcare', name: 'كار كير', cat: 4, blurb: 'إدارة صيانة السيارات ومتابعتها من المتصفح.', repos: [['carcare', 'web']] },
  { id: 'ruler', name: 'المسطرة', cat: 4, blurb: 'مسطرة بمقياس حقيقي على الشاشة، وقياس بالكاميرا بمساعدة جسم معروف المقاس.', repos: [['ruler', 'web']] },
  { id: 'files', name: 'عجلة الملفات', cat: 5, blurb: 'تحويل صيغ الصور وضغطها وقصها وطمسها وحذف بياناتها الوصفية، على الجهاز نفسه.', repos: [], claude: [['افتح', 'https://claude.ai/artifact/2CKAnLmi4WCVv7xVTNohdv']], date: '2026-10-21' },
];
