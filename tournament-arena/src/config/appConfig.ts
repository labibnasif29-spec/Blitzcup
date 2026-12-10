import type {
  NotificationCategory,
  PaymentMethod,
  TournamentCategory,
} from '../types';

export const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

export interface CategoryMeta {
  id: TournamentCategory;
  title: string;
  subtitle: string;
  gradient: string;
  badgeAccent: string;
  artworkType: 'regular' | 'premium' | 'free' | 'championship';
}

export interface PaymentMethodConfig {
  id: PaymentMethod;
  label: string;
  adminNumber: string;
  accountType: string;
  brandColor: string;
  accentBg: string;
  shortCode: string;
  steps: string[];
}

export const APP_CONFIG = {
  appName: 'BlitzCup',
  brandPartOne: 'BLITZ',
  brandPartTwo: 'CUP',
  version: 'v1.0',
  currencySymbol: '৳',
  currencyCode: 'BDT',
  timezone: 'Asia/Dhaka',
  minDepositAmount: 20,
  minWithdrawAmount: 100,
  quickDepositChips: [50, 100, 200, 500] as const,
  maxScreenshotBytes: 2 * 1024 * 1024, // 2MB
  allowedScreenshotTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
  referBonusAmount: 10,
  // Optional custom logo URLs/paths — if set, Wallet renders <img> instead of the default SVG logo
  paymentLogos: {
    bkash: undefined,
    nagad: undefined,
    rocket: undefined,
  } as { bkash?: string; nagad?: string; rocket?: string },
  lobbyQuickReplies: [
    'হাই, রেডি?',
    'রুম কোড দাও',
    'কোড দিচ্ছি...',
    '৫ মিনিট ওয়েট করো',
    'ম্যাচ শেষ',
  ] as const,
  support: {
    telegramChannelName: '@BlitzCupBD',
    telegramUrl: 'https://t.me/BlitzCupBD',
    whatsappNumber: '+8801711000070',
    supportEmail: 'support@blitzcup.app',
    workingHours: '10:00 AM – 11:30 PM (Dhaka Time)',
  },
  notice: {
    version: '2026-v1.0',
    title: 'নোটিশ',
    bullets: [
      '✅ bKash / Nagad / Rocket এর মাধ্যমে ডিপোজিট করে টাকা এড করুন।',
      '🎮 হোম পেজ থেকে আপনার পছন্দের মোডে জয়েন করে আকর্ষণীয় প্রাইজমানি জিতুন।',
      '💬 যেকোনো সমস্যায় Support বাটনে ক্লিক করে আমাদের সাথে যোগাযোগ করুন।',
      '🚫 একাধিক অ্যাকাউন্ট দিয়ে খেললে সেই প্লেয়ারকে অ্যাপ থেকে BAN করা হবে।',
    ],
    ctaLabel: 'Okay',
  },
  promoBanner: {
    text: 'যারা ফ্রি ম্যাচ খেলতে চান — হোম পেজ থেকে ফ্রি ম্যাচে জয়েন করুন',
    ctaText: 'Free Match এ ক্লিক করুন',
    targetCategory: 'free-match' as TournamentCategory,
  },
  categories: [
    {
      id: 'regular',
      title: 'E FOOTBALL REGULAR',
      subtitle: 'Daily 1v1 Quick Matches',
      gradient: 'from-blue-600 via-indigo-600 to-violet-700',
      badgeAccent: 'blue',
      artworkType: 'regular',
    },
    {
      id: 'premium',
      title: 'PREMIUM TOURNAMENT',
      subtitle: 'High Stakes Prize Pools',
      gradient: 'from-amber-500 via-orange-500 to-rose-600',
      badgeAccent: 'amber',
      artworkType: 'premium',
    },
    {
      id: 'free-match',
      title: 'FREE MATCH',
      subtitle: 'Zero Entry · Win Real Rewards',
      gradient: 'from-emerald-500 via-teal-500 to-cyan-600',
      badgeAccent: 'emerald',
      artworkType: 'free',
    },
    {
      id: 'championship',
      title: 'CHAMPIONSHIP',
      subtitle: 'Grand Knockout Cups',
      gradient: 'from-fuchsia-600 via-purple-600 to-indigo-700',
      badgeAccent: 'purple',
      artworkType: 'championship',
    },
  ] as CategoryMeta[],
  paymentMethods: {
    bkash: {
      id: 'bkash',
      label: 'bKash',
      adminNumber: '01711000070',
      accountType: 'Personal',
      brandColor: '#E2136E',
      accentBg: '#FCE7F3',
      shortCode: 'bK',
      steps: [
        'Open your bKash app or dial *247# and choose "Send Money".',
        'Send the exact deposit amount to the Personal bKash number above.',
        'Copy the Transaction ID (TrxID) from the confirmation SMS.',
        'Enter your sender bKash number & TrxID below and tap Submit.',
      ],
    },
    nagad: {
      id: 'nagad',
      label: 'Nagad',
      adminNumber: '01819000070',
      accountType: 'Personal',
      brandColor: '#EC1C24',
      accentBg: '#FEE2E2',
      shortCode: 'Ng',
      steps: [
        'Open your Nagad app or dial *167# and select "Send Money".',
        'Transfer the exact amount to the Personal Nagad number shown above.',
        'Note down the Transaction ID (TrxID) from Nagad receipt.',
        'Fill in your Nagad number and TrxID below for admin verification.',
      ],
    },
    rocket: {
      id: 'rocket',
      label: 'Rocket',
      adminNumber: '01911000070',
      accountType: 'Personal',
      brandColor: '#8C3494',
      accentBg: '#F3E8FF',
      shortCode: 'Rk',
      steps: [
        'Open Rocket app or dial *322# and tap "Send Money".',
        'Send the exact amount to the Personal Rocket number above.',
        'Copy the TxnId from the confirmation message.',
        'Provide your Rocket sender number and TrxID below to submit.',
      ],
    },
  } as Record<PaymentMethod, PaymentMethodConfig>,
  notificationCategories: [
    {
      id: 'new_match' as NotificationCategory,
      label: 'New Match Alerts',
      description: 'Get notified when fresh eFootball tournaments open.',
    },
    {
      id: 'room_alert' as NotificationCategory,
      label: 'Room ID & Match Alerts',
      description: 'Instant alerts when Room ID & Password are published.',
    },
    {
      id: 'wallet_update' as NotificationCategory,
      label: 'Deposit & Withdraw Updates',
      description: 'Approval status updates for your wallet requests.',
    },
    {
      id: 'admin_notice' as NotificationCategory,
      label: 'Admin Notices',
      description: 'Important tournament rules and platform announcements.',
    },
  ],
  rulesAndPolicy: {
    rules: [
      '📜 অ্যাপের নিয়ম ও শর্তাবলি (App Rules & Regulations)',
      '',
      '১. অ্যাকাউন্টের নিয়ম',
      '- প্রতিটি প্লেয়ারের জন্য মাত্র ১টি অ্যাকাউন্ট অনুমোদিত।',
      '- রেজিস্ট্রেশনের সময় সঠিক নাম, সচল মোবাইল নাম্বার এবং নিজের আসল eFootball IGN ও Owner ID দিতে হবে।',
      '- একই ব্যক্তি একাধিক (Fake/Multiple) অ্যাকাউন্ট খুললে বা ব্যবহার করলে তার সব অ্যাকাউন্ট স্থায়ীভাবে BAN করা হবে।',
      '',
      '২. ফেয়ার প্লে ও খেলার নিয়ম',
      '- ম্যাচ চলাকালীন কোনো প্রকার হ্যাক, গ্লিচ, ল্যাগ চিটিং বা অসৎ উপায় অবলম্বন করা সম্পূর্ণ নিষিদ্ধ।',
      '- ম্যাচ শেষ হওয়ার পর সঠিক স্কোর ও আসল স্ক্রিনশট সাবমিট করতে হবে।',
      '- এডিট করা বা ভুয়া (Fake) স্ক্রিনশট জমা দিলে অ্যাকাউন্ট স্থায়ীভাবে BAN করা হবে এবং ওয়ালেটের ব্যালেন্স বাজেয়াপ্ত হবে।',
      '',
      '৩. ম্যাচের সময় ও লাইভ চ্যাট',
      '- নির্ধারিত ম্যাচের সময়েই My Match-এর ভেতর ১v১ লাইভ চ্যাট আনলক হবে।',
      '- সময়মতো উপস্থিত না হলে বা অপোনেন্টকে রেসপন্স না করলে ওয়াকওভার (Walkover) হিসেবে অপোনেন্টকে বিজয়ী ঘোষণা করা হতে পারে।',
      '- লাইভ চ্যাটে কোনো প্রকার গালিগালাজ, হুমকি বা অশালীন আচরণ করলে সাথে সাথে অ্যাকাউন্ট সাসপেন্ড/ব্যান করা হবে।',
      '',
      '৪. ডিসপিউট ও অ্যাডমিনের সিদ্ধান্ত',
      '- ম্যাচ নিয়ে কোনো সমস্যা বা অভিযোগ থাকলে পর্যাপ্ত প্রমাণসহ (স্ক্রিনশট/চ্যাট হিস্ট্রি) রিপোর্ট বা সাপোর্টে যোগাযোগ করতে হবে।',
      '- লাইভ চ্যাট ও জমা দেওয়া প্রমাণ যাচাই করে অ্যাডমিন যে সিদ্ধান্ত নেবেন, সেটিই চূড়ান্ত হিসেবে গণ্য হবে।',
      '',
      '৫. নিয়ম পরিবর্তনের অধিকার',
      '- টুর্নামেন্ট সুষ্ঠুভাবে পরিচালনার স্বার্থে অ্যাডমিন যেকোনো সময় এই নিয়মাবলি আপডেট বা পরিবর্তন করার অধিকার সংরক্ষণ করেন।',
    ],
    policy: [
      '💳 ওয়ালেট ও প্রাইভেসি পলিসি (Wallet & Privacy Policy)',
      '',
      '১. ডিপোজিট (টাকা অ্যাড করার নিয়ম)',
      '- ডিপোজিট করার আগে অবশ্যই অ্যাপে দেওয়া বর্তমান অফিসিয়াল bKash / Nagad / Rocket নাম্বার দেখে Send Money করবেন।',
      '- টাকা পাঠানোর পর নিজের Sender নাম্বার এবং সঠিক TrxID সাবমিট করুন। অ্যাডমিন যাচাই করার পর আপনার ওয়ালেটে ব্যালেন্স যোগ হবে।',
      '- টাকা না পাঠিয়ে ভুয়া TrxID দিয়ে বারবার রিকোয়েস্ট পাঠালে অ্যাকাউন্ট স্থায়ীভাবে BAN করা হবে।',
      '',
      '২. ডিপোজিট ও উইনিং ব্যালেন্সের পার্থক্য',
      '- Deposit Balance: ডিপোজিট করা টাকা সরাসরি উইথড্র করা যাবে না—এই টাকা দিয়ে শুধু টুর্নামেন্ট/ম্যাচে জয়েন করা যাবে।',
      '- Winnings Balance: ম্যাচ জিতে আপনি যে সম্পূর্ণ প্রাইজমানি পাবেন, তা সরাসরি আপনার Winnings Balance-এ যোগ হবে এবং আপনি যেকোনো সময় এটি উইথড্র করতে পারবেন।',
      '',
      '৩. উইথড্র (টাকা তোলার নিয়ম)',
      '- শুধুমাত্র Winnings Balance থেকে মিনিমাম লিমিট পূরণ হলে উইথড্র রিকোয়েস্ট দেওয়া যাবে।',
      '- উইথড্র করার সময় নিজের সঠিক bKash / Nagad / Rocket নাম্বার যাচাই করে দেবেন। ভুল নাম্বার দেওয়ার কারণে টাকা অন্য কোথাও গেলে অ্যাপ কর্তৃপক্ষ দায়ী থাকবে না।',
      '- কোনো কারণে উইথড্র রিকোয়েস্ট রিজেক্ট হলে আপনার টাকা স্বয়ংক্রিয়ভাবে Winnings Balance-এ ফেরত দেওয়া হবে।',
      '',
      '৪. ম্যাচ ক্যান্সেল ও রিফান্ড',
      '- টেকনিক্যাল সমস্যা বা অপোনেন্ট না পাওয়ার কারণে অ্যাডমিন কোনো ম্যাচ ক্যান্সেল করলে, অংশগ্রহণকারী প্লেয়ারের সম্পূর্ণ এন্ট্রি ফি ওয়ালেটে রিফান্ড করা হবে।',
      '',
      '৫. প্রাইভেসি ও তথ্যের নিরাপত্তা',
      '- আপনার নাম, ইমেইল, ফোন নাম্বার এবং eFootball আইডি শুধুমাত্র টুর্নামেন্ট পরিচালনা, পেমেন্ট ভেরিফিকেশন এবং সাপোর্ট দেওয়ার কাজে ব্যবহৃত হয়।',
      '- আপনার কোনো ব্যক্তিগত তথ্য কখনোই তৃতীয় কোনো ব্যক্তি বা প্রতিষ্ঠানের কাছে বিক্রি বা শেয়ার করা হয় না।',
    ],
  },
} as const;
