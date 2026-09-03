/* ==========================================================================
   林彥廷｜AI實驗室 · v3 合併版｜內容檔
   --------------------------------------------------------------------------
   內容正本 = codex 分支的 content/siteContent.ts（2026-09-02 已核准）。
   下面的姓名、定位、自我介紹、三個實驗方向、Instagram 網址皆為逐字搬移，
   沒有改寫、沒有補句。Hero 輪播三句取自該版 src/sections/hero.ts。

   要改字或換連結，只動這個檔。改完存檔、重整瀏覽器就生效。
   ========================================================================== */

window.SITE = {

  /* ── 身分（逐字取自已核准內容） ───────────────────────────────────── */
  name: '林彥廷',
  nameEn: 'LIN YEN-TING',
  positioning: '持續動手實驗，並公開分享過程的 AI 實驗者。',

  /* Hero 垂直輪播：固定句 ＋ 三句推換（取自 A 版 hero.ts） */
  heroPromise: {
    prefix: '把 AI 用進保險工作的每一天：',
    phrases: ['讓客戶記得你', '讓文書不耗你', '讓影片幫你說話']
  },
  scrollCue: '繼續探索',

  /* ── 一句話認識我（逐字取自已核准 intro） ─────────────────────────── */
  about: {
    label: '一句話認識我',
    lines: [
      'AI 好像很強。',
      '但多數人只聽說過，還沒有真正體驗過。',
      '我用 AI 解決每天工作中低價值而且煩人的事情。'
    ]
  },

  /* ── 我正在實驗什麼（三個方向，逐字取自已核准 themes） ────────────── */
  themesLabel: '我正在實驗什麼',
  themes: [
    {
      index: '01',
      kind: 'video',
      eyebrow: 'GENERATIVE VIDEO',
      title: '把想法，變成看得見的影格',
      description: '最近持續實驗 AI 影片生成，從提示詞、畫面到動作，一次次看見差異。',
      details: ['提示詞', '影格', '動作'],
      /* 把 A 版原本放在 Hero 的影片移到這裡當作品證據。首屏不再背它，
         接近視窗才下載、真的看得見才播。已重壓成 540×960 並加 faststart：
         2.37MB → 277KB。原始 720×1280 母帶保留在 codex 分支，沒有被覆蓋。 */
      media: {
        type: 'video',
        src: 'assets/media/ai-video-sample.mp4',
        poster: 'assets/img/ai-video-poster.webp',   // 影片實際首格，比例完全一致
        width: 540, height: 960,
        caption: '這段影片是用 Seedance 2.0 Mini 生成的。5 秒、無聲。'
      }
    },
    {
      index: '02',
      kind: 'relationships',
      eyebrow: 'RELATIONSHIP MEMORY',
      title: '說一句話，幫我把關係記下來',
      description: '一天拜訪七小時，回家還要花一、兩小時整理客戶資料。像平常聊天一樣說一句，AI 就能整理成人物卡與關係圖。',
      details: ['人物卡', '關係圖', '活動邀約'],
      /* v3 新增：A 版星系圖 Demo 的靜態預覽，一秒看懂再決定要不要點進去 */
      media: {
        type: 'image',
        src: 'assets/img/galaxy-preview.webp',
        width: 880, height: 671,
        alt: '人物關係星系圖示範畫面，中心人物向外連出家庭、興趣與活動節點',
        caption: '示範資料，不是真實客戶。'
      },
      action: {
        label: '打開人物關係圖',
        href: 'relationship-demo.html'
      }
    },
    {
      index: '03',
      kind: 'documents',
      eyebrow: 'INSURANCE OPERATIONS',
      title: '讓行政文書，不再反覆消耗時間',
      description: '把零散的保險行政與文書工作整理成可以理解、可以執行的流程。',
      details: ['分類', '待辦', '流程']
    }
  ],

  /* ── 精選實驗 ─────────────────────────────────────────────────────
     方案 A（2026-09-02 已定案）：沒有選定的真實案例時，整個區塊完全不渲染。
     不顯示「整理中」、不放空卡片、不放假連結。

     顯示規則由案例數決定，不用等湊滿三篇：
       0 篇 → 整區隱藏　1 篇 → 單張卡　2 篇以上 → 卡片列
     要開通只要往下面陣列加物件，格式：
       { id, date, kind, title, finding, cover:'frames'|'chart'|'verify', href }
     ──────────────────────────────────────────────────────────────── */
  experimentsLabel: '三個精選實驗',
  experimentsNote: '每一則都是實際做過、已經公開發布的紀錄。',
  experimentCta: '查看完整紀錄',
  experiments: [],

  /* ── 繼續追蹤 ─────────────────────────────────────────────────────── */
  followLabel: '繼續追蹤林彥廷',
  followLine: '每天一則。真的做過的才寫。',

  /* primary: true 的只能有一個。href 填 null 會渲染成「未啟用」，不做假的 # 連結。 */
  socials: [
    {
      key: 'instagram',
      label: 'Instagram',
      handle: '@timzz1208',
      href: 'https://www.instagram.com/timzz1208?igsi=MWJlNGhxdGFkd3l5dg==',
      primary: true
    }
  ],

  footer: {
    left: '林彥廷｜AI實驗室',
    right: 'EXPERIMENT LOG'
  }
};
