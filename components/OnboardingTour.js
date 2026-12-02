'use client';

import { useEffect, useState } from 'react';

export const TOUR_STORAGE_KEY = 'catatstruk_tour_done_v1';

const TOUR_STEPS = {
  en: [
    {
      icon: '🇮🇩',
      title: 'What is CatatStruk?',
      desc: 'CatatStruk is an app from Indonesia. In Indonesian, "Catat" means to record and "Struk" means receipt — scan shopping receipts into the app, split bills so everyone knows their share, and track office reimbursements (company receivables).',
    },
    {
      icon: '📊',
      title: 'Budget, Quarter Streak & Categories',
      desc: 'Monitor monthly or averaged Quarter/Yearly spending against your monthly limit. Earn +1 Badge per 3 consecutive under-budget months up to 4/4 per year (based on the selected year), plus see how many months remain for the next streak — exceeding the limit even once deducts 1 Badge! Click any Category or Top Merchant to view full receipt & item details.',
    },
    {
      icon: '💼',
      title: 'Reimburse & Split Bills',
      desc: 'Mark office reimbursements in one tap (auto-excluded from personal expenses) and split bills easily with Friends & Groups.',
    },
    {
      icon: '🗓️',
      title: 'Itinerary Planner',
      desc: 'Organize trip schedules by Day 1, Day 2, and beyond with daily subtotals, group split estimates, and budget limit alerts.',
    },
    {
      icon: '✨',
      title: 'Social Journal (Friends Only)',
      desc: 'Share reviews of your favorite cafes, hobbies, and stays (up to 3 photos). Your Social Journal is private — only you and your Friend List can see each other’s posts.',
    },
    {
      icon: '🧭',
      title: 'Dashboard Actions & Sidebars',
      desc: 'On Web, Upload & Manual buttons stay in the Dashboard sticky header (and Bottom Nav on Mobile). Left Menu (☰): Dashboard, Itinerary, Social Journal & Tour. Right Profile: Friends, Settings & Sign Out.',
    },
    {
      icon: '🔐',
      title: 'Security Lock & Multi-Language',
      desc: 'Your account locks automatically on Dashboard entry or 15 minutes of idle time. Switch between EN, ID, JP, ES, KO, and ZH anytime.',
    },
  ],
  id: [
    {
      icon: '🇮🇩',
      title: 'Apa itu CatatStruk?',
      desc: 'CatatStruk adalah aplikasi karya Indonesia. "Catat" berarti mencatat dan "Struk" berarti bukti belanja — scan struk ke aplikasi, pecah struk (split bill) agar tiap orang tahu harus bayar berapa, serta catat piutang reimbursement kantor.',
    },
    {
      icon: '📊',
      title: 'Anggaran, Badge Streak & Kategori',
      desc: 'Pantau pengeluaran bulanan maupun rata-rata Quarter/Tahunan terhadap Batas Anggaran / Bulan. Raih Total Badge 0/4–4/4 per tahun sesuai tahun yang dipilih (3 bulan berturut-turut di bawah limit = +1 Badge, lengkap dengan info sisa bulan menuju streak berikutnya) — melebihi limit 1x saja mengurangi 1 Badge! Klik Kategori atau Toko Teratas untuk detail struk & item.',
    },
    {
      icon: '💼',
      title: 'Reimburse & Patungan Grup',
      desc: 'Tandai klaim kantor sekali klik (otomatis keluar dari pengeluaran pribadi) dan bagi tagihan dengan Teman & Grup.',
    },
    {
      icon: '🗓️',
      title: 'Itinerary Planner',
      desc: 'Susun jadwal perjalanan per Hari 1, Hari 2, dst. lengkap dengan subtotal harian, estimasi patungan, dan peringatan batas budget.',
    },
    {
      icon: '✨',
      title: 'Social Journal (Khusus Friend List)',
      desc: 'Bagikan ulasan kafe, hobi, atau penginapan favoritmu (maks. 3 foto). Social Journal bersifat privat — hanya kamu dan teman di Friend List yang bisa saling melihat postingan.',
    },
    {
      icon: '🧭',
      title: 'Tombol Upload & Menu Sidebar',
      desc: 'Di Web, tombol Upload & Manual ada di sticky header Dashboard (di Mobile ada di Bottom Bar). Hamburger Kiri (☰): Dashboard, Itinerary, Social Journal & Tour. Profil Kanan: Friends, Settings, Keluar Akun (plus Bahasa & Tema di mobile).',
    },
    {
      icon: '🔐',
      title: 'Kunci Keamanan & Multi-Bahasa',
      desc: 'Layar otomatis terkunci saat masuk Dashboard atau idle 15 menit. Ganti bahasa EN, ID, JP, ES, KO, dan ZH kapan saja.',
    },
  ],
  ja: [
    {
      icon: '🇮🇩',
      title: 'CatatStrukとは？',
      desc: 'CatatStrukはインドネシア発のアプリです。インドネシア語で「Catat＝記録する」「Struk＝レシート」を意味し、レシートをスキャンして割り勘額を計算したり、会社の経費立替（精算待ち）を管理できます。',
    },
    {
      icon: '📊',
      title: '予算＆カテゴリ分析',
      desc: '月間・年間の支出や予算上限を把握し、よく使う店舗を合計金額や来店回数で確認できます。',
    },
    {
      icon: '💼',
      title: '経費精算＆割り勘',
      desc: 'ワンタップで経費精算済みにマークでき、フレンドやグループとの割り勘もかんたんに管理できます。',
    },
    {
      icon: '🗓️',
      title: '旅程プランナー',
      desc: '1日目・2日目ごとのスケジュールや日別小計、グループ割り勘見積もり、予算アラートを一元管理できます。',
    },
    {
      icon: '✨',
      title: 'ソーシャルジャーナル（フレンド限定）',
      desc: 'お気に入りのカフェや趣味・宿泊先のレビューを最大3枚の写真付きで共有。フレンドリスト内の友達同士だけで安心して閲覧できます。',
    },
    {
      icon: '🧭',
      title: '左右のサイドバーメニュー',
      desc: '左メニュー(☰)：ダッシュボード、旅程プランナー、ソーシャルジャーナル、ガイドへ移動。右プロフィール：フレンド＆グループ管理、アカウント設定、ログアウト（モバイルでは言語・テーマも変更可）。',
    },
    {
      icon: '🔐',
      title: 'セキュリティロック＆多言語対応',
      desc: 'ページ移動時や15分間の無操作で自動ロック。EN・ID・JPの3言語をいつでも切り替えられます。',
    },
  ],
  es: [
    {
      icon: '🇮🇩',
      title: '¿Qué es CatatStruk?',
      desc: 'CatatStruk es una aplicación creada en Indonesia. En indonesio, "Catat" significa registrar y "Struk" significa recibo: escanea tus compras, divide la cuenta para que cada persona sepa cuánto pagar y controla reembolsos de oficina.',
    },
    {
      icon: '📊',
      title: 'Presupuesto y Análisis',
      desc: 'Controla tus gastos mensuales o anuales, fija un límite de presupuesto y consulta tus comercios principales por gasto o visitas.',
    },
    {
      icon: '💼',
      title: 'Reembolsos y Cuentas Divididas',
      desc: 'Marca reembolsos de oficina con un toque y divide gastos fácilmente con tus Amigos y Grupos.',
    },
    {
      icon: '🗓️',
      title: 'Planificador de Viajes',
      desc: 'Organiza tu agenda por Día 1, Día 2 y más, con subtotales diarios, división grupal y alertas de presupuesto.',
    },
    {
      icon: '✨',
      title: 'Diario Social (Solo Amigos)',
      desc: 'Comparte reseñas de cafés, pasatiempos y viajes (hasta 3 fotos). Tu Diario Social es privado: solo tú y tu lista de amigos pueden ver las publicaciones.',
    },
    {
      icon: '🧭',
      title: 'Menús Laterales Izquierdo y Derecho',
      desc: 'Menú Izquierdo (☰): Navega entre Inicio, Planificador de Viajes, Diario Social y Guía. Perfil Derecho: Gestiona Amigos y Grupos, Ajustes de Cuenta y Cerrar Sesión (más Idioma y Tema en móvil).',
    },
    {
      icon: '🔐',
      title: 'Bloqueo de Seguridad y Multi-Idioma',
      desc: 'Tu cuenta se bloquea automáticamente al abrir el inicio o tras 15 minutos inactivos. Cambia entre EN, ID, JP, ES, KO y ZH cuando quieras.',
    },
  ],
  ko: [
    {
      icon: '🇮🇩',
      title: 'CatatStruk란?',
      desc: 'CatatStruk는 인도네시아에서 만든 앱입니다. "Catat(기록)" + "Struk(영수증)"이라는 뜻으로, 영수증을 스캔해 기록하고 더치페이 정산 및 회사 경비 청구를 간편하게 관리합니다.',
    },
    {
      icon: '📊',
      title: '예산 및 카테고리 분석',
      desc: '월간/연간 지출과 목표 예산을 확인하고, 지출액 또는 방문 횟수 기준으로 자주 가는 매장을 한눈에 볼 수 있습니다.',
    },
    {
      icon: '💼',
      title: '경비 청구 & 그룹 더치페이',
      desc: '원터치로 회사 경비 청구를 표시하고 친구·그룹과 더치페이를 손쉽게 정산하세요.',
    },
    {
      icon: '🗓️',
      title: '여행 일정 플래너',
      desc: '1일차, 2일차별 일정과 일별 소계, 그룹 분담금 예상액, 예산 초과 알림을 한곳에서 관리하세요.',
    },
    {
      icon: '✨',
      title: '소셜 저널 (친구 전용)',
      desc: '카페, 취미, 숙소 리뷰(사진 최대 3장)를 공유하세요. 친구 목록에 등록된 친구들끼리만 게시물을 볼 수 있어 안전합니다.',
    },
    {
      icon: '🧭',
      title: '좌·우 사이드바 메뉴 안내',
      desc: '왼쪽 메뉴(☰): 대시보드, 여행 일정, 소셜 저널, 앱 가이드 이동. 오른쪽 프로필: 친구 & 그룹 관리, 계정 설정, 로그아웃(모바일에서는 언어·테마 포함).',
    },
    {
      icon: '🔐',
      title: '보안 잠금 & 다국어 지원',
      desc: '대시보드 진입 시 또는 15분 미사용 시 자동 잠금됩니다. EN, ID, JP, ES, KO, ZH 6개 언어를 지원합니다.',
    },
  ],
  zh: [
    {
      icon: '🇮🇩',
      title: '什么是 CatatStruk？',
      desc: 'CatatStruk 是一款来自印度尼西亚的应用。“Catat”意为记录，“Struk”意为购物小票——扫描小票即可记账、AA 分账并追踪公司报销应收款。',
    },
    {
      icon: '📊',
      title: '预算与分类分析',
      desc: '实时追踪月度/年度支出与预算上限，并按消费金额或到访次数查看常去商户。',
    },
    {
      icon: '💼',
      title: '报销追踪与群组分账',
      desc: '一键标记公司报销，并与好友和群组轻松分摊每一笔账单。',
    },
    {
      icon: '🗓️',
      title: '行程规划',
      desc: '按第 1 天、第 2 天规划日程，提供每日小计、群组 AA 估算与预算超支提醒。',
    },
    {
      icon: '✨',
      title: '社交日志（仅限好友）',
      desc: '分享美食、爱好、住宿等探店评价（最多 3 张照片）。社交日志仅对你的好友列表可见，私密更安心。',
    },
    {
      icon: '🧭',
      title: '左右侧边栏功能说明',
      desc: '左侧菜单 (☰)：在首页、行程规划、社交日志与应用导览间切换。右侧个人资料：管理好友与群组、账户设置、退出登录（移动端含语言与深浅主题切换）。',
    },
    {
      icon: '🔐',
      title: '安全锁屏与多语言支持',
      desc: '进入首页或闲置超过 15 分钟将自动锁屏，支持 EN、ID、JP、ES、KO、ZH 六种语言自由切换。',
    },
  ],
};

export default function OnboardingTour({ open, lang = 'en', onClose }) {
  const [stepIdx, setStepIdx] = useState(0);
  const steps = TOUR_STEPS[lang] || TOUR_STEPS.en;
  const current = steps[stepIdx] || steps[0];
  const isLast = stepIdx >= steps.length - 1;

  useEffect(() => {
    if (open) setStepIdx(0);
  }, [open]);

  if (!open) return null;

  const finishTour = () => {
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } catch { }
    if (onClose) onClose();
  };

  return (
    <div className="tour-overlay" role="dialog" aria-modal="true" aria-labelledby="tour-step-title">
      <div className="tour-card">
        <div className="tour-top-bar">
          <span className="auth-badge">
            {lang === 'ja' ? 'アプリガイド' : lang === 'ko' ? '앱 가이드' : lang === 'zh' ? '应用导览' : lang === 'es' ? 'GUÍA DE LA APP' : lang === 'id' ? 'PANDUAN APLIKASI' : 'APP TOUR GUIDE'} • {stepIdx + 1}/{steps.length}
          </span>
          <button type="button" className="tour-skip-btn" onClick={finishTour}>
            {lang === 'ja' ? 'スキップ' : lang === 'ko' ? '건너뛰기' : lang === 'zh' ? '跳过' : lang === 'es' ? 'Omitir' : lang === 'id' ? 'Lewati' : 'Skip'}
          </button>
        </div>

        <div className="tour-body">
          <div className="tour-icon-badge" aria-hidden="true">{current.icon}</div>
          <h3 id="tour-step-title" className="tour-title">{current.title}</h3>
          <p className="tour-desc">{current.desc}</p>
        </div>

        <div className="tour-dots" aria-hidden="true">
          {steps.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`tour-dot${idx === stepIdx ? ' active' : ''}`}
              onClick={() => setStepIdx(idx)}
              aria-label={`Step ${idx + 1}`}
            />
          ))}
        </div>

        <div className="tour-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          >
            {lang === 'ja' ? '戻る' : lang === 'ko' ? '이전' : lang === 'zh' ? '上一步' : lang === 'es' ? 'Atrás' : lang === 'id' ? 'Kembali' : 'Back'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (isLast) finishTour();
              else setStepIdx((i) => Math.min(steps.length - 1, i + 1));
            }}
          >
            {isLast
              ? (lang === 'ja' ? 'はじめる' : lang === 'ko' ? '시작하기' : lang === 'zh' ? '开始使用' : lang === 'es' ? 'Empezar' : lang === 'id' ? 'Mulai Sekarang' : 'Get Started')
              : (lang === 'ja' ? '次へ →' : lang === 'ko' ? '다음 →' : lang === 'zh' ? '下一步 →' : lang === 'es' ? 'Siguiente →' : lang === 'id' ? 'Lanjut →' : 'Next →')}
          </button>
        </div>
      </div>
    </div>
  );
}
