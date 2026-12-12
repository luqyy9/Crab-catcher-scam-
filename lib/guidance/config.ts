import type {
  BranchDef,
  ContactDef,
  GuidanceItemDef,
  LocalizedText,
  ScamType,
  ScamTypePlaybook,
} from "./types";

/**
 * All user-facing guidance content lives here.
 *
 * Rules for editing:
 * 1. Keep sentences short and calm. No blame, no jargon.
 * 2. Every item needs English (`en`) and Bahasa Melayu (`ms`).
 * 3. Contacts need a `lastVerified` date and at least one official source.
 *    Re-check them against the official page before changing the date.
 */

export const STEPS: Record<string, GuidanceItemDef> = {
  stop: {
    id: "stop",
    text: {
      en: "Stop interacting with the sender.",
      ms: "Hentikan interaksi dengan pengirim.",
    },
    reason: {
      en: "Replying confirms your number is active and keeps you in the scammer's script.",
      ms: "Membalas mengesahkan nombor anda aktif dan mengekalkan anda dalam skrip penipu.",
    },
  },
  evidence: {
    id: "evidence",
    text: {
      en: "Screenshot the message, sender and link as evidence.",
      ms: "Tangkap skrin mesej, pengirim dan pautan sebagai bukti.",
    },
    reason: {
      en: "Screenshots are the fastest proof for your bank and the police.",
      ms: "Tangkapan skrin ialah bukti terpantas untuk bank anda dan polis.",
    },
  },
  block: {
    id: "block",
    text: {
      en: "Block and report the sender in the app.",
      ms: "Sekat dan laporkan pengirim dalam aplikasi.",
    },
    reason: {
      en: "Blocking stops further pressure, and reporting can protect other people.",
      ms: "Menyekat menghentikan tekanan selanjutnya, dan laporan boleh melindungi orang lain.",
    },
  },
  official: {
    id: "official",
    text: {
      en: "Contact the real organisation using its official website or the number on your card.",
      ms: "Hubungi organisasi sebenar melalui laman web rasmi atau nombor pada kad anda.",
    },
    reason: {
      en: "Official channels are the only reliable way to know whether the message is real.",
      ms: "Saluran rasmi ialah satu-satunya cara yang boleh dipercayai untuk mengetahui sama ada mesej itu benar.",
    },
  },
  authorities: {
    id: "authorities",
    text: {
      en: "Report to the proper authorities.",
      ms: "Laporkan kepada pihak berkuasa yang betul.",
    },
    reason: {
      en: "A fast report can help freeze stolen money and warn other people.",
      ms: "Laporan pantas boleh membantu membekukan wang curi dan memberi amaran kepada orang lain.",
    },
  },
  warn: {
    id: "warn",
    text: {
      en: "Warn family and friends using a defanged copy of the message.",
      ms: "Beri amaran kepada keluarga dan rakan menggunakan salinan mesej yang dipatahkan pautannya.",
    },
    reason: {
      en: "The same scam may be sent to people who trust you.",
      ms: "Penipuan yang sama mungkin dihantar kepada orang yang mempercayai anda.",
    },
  },
  bank_official: {
    id: "bank_official",
    text: {
      en: "Call your bank on the number on your card or in its official app.",
      ms: "Hubungi bank anda melalui nombor pada kad anda atau dalam aplikasi rasminya.",
    },
    reason: {
      en: "It is the only safe way to find out whether the bank really contacted you.",
      ms: "Ia satu-satunya cara selamat untuk mengetahui sama ada bank benar-benar menghubungi anda.",
    },
  },
  courier_official: {
    id: "courier_official",
    text: {
      en: "Track the parcel on the courier's official website or app.",
      ms: "Jejaki bungkusan di laman web atau aplikasi rasmi kurier.",
    },
    reason: {
      en: "A fake fee page often copies the real tracking page.",
      ms: "Halaman yuran palsu sering meniru halaman penjejakan sebenar.",
    },
  },
  investment_check: {
    id: "investment_check",
    text: {
      en: "Check the offer on the Securities Commission's investor alert list.",
      ms: "Semak tawaran itu dalam senarai amaran pelabur Suruhanjaya Sekuriti.",
    },
    reason: {
      en: "Unlicensed investment offers are not protected by law.",
      ms: "Tawaran pelaburan tanpa lesen tidak dilindungi oleh undang-undang.",
    },
  },
  job_verify: {
    id: "job_verify",
    text: {
      en: "Verify the employer and never pay a deposit to get a job.",
      ms: "Sahkan majikan dan jangan bayar deposit untuk mendapatkan kerja.",
    },
    reason: {
      en: "Real employers do not ask you to pay money to start work.",
      ms: "Majikan sebenar tidak meminta anda membayar wang untuk mula bekerja.",
    },
  },
  romance_support: {
    id: "romance_support",
    text: {
      en: "Tell someone you trust before you send any money.",
      ms: "Beritahu seseorang yang anda percayai sebelum menghantar wang.",
    },
    reason: {
      en: "Secrecy is part of the manipulation; a second person can spot the pattern.",
      ms: "Kerahsiaan ialah sebahagian daripada manipulasi; orang kedua boleh mengesan corak itu.",
    },
  },
  police_official: {
    id: "police_official",
    text: {
      en: "Hang up and call the agency's official number yourself.",
      ms: "Tutup panggilan dan hubungi nombor rasmi agensi itu sendiri.",
    },
    reason: {
      en: "Real officers do not ask you to move money to a \"safe account\".",
      ms: "Pegawai sebenar tidak meminta anda memindahkan wang ke \"akaun selamat\".",
    },
  },
  tech_disconnect: {
    id: "tech_disconnect",
    text: {
      en: "Disconnect from the internet and remove any app or file you installed.",
      ms: "Putuskan sambungan internet dan buang apa-apa aplikasi atau fail yang anda pasang.",
    },
    reason: {
      en: "Remote-access apps give the scammer control of your phone.",
      ms: "Aplikasi akses jauh memberi penipu kawalan ke atas telefon anda.",
    },
  },
  otp_bank: {
    id: "otp_bank",
    text: {
      en: "If you shared a code, call your bank now and ask them to freeze online banking.",
      ms: "Jika anda berkongsi kod, hubungi bank anda sekarang dan minta mereka membekukan perbankan dalam talian.",
    },
    reason: {
      en: "The code may already have approved a payment.",
      ms: "Kod itu mungkin sudah meluluskan pembayaran.",
    },
  },
};

export const DONT_DOS: GuidanceItemDef[] = [
  {
    id: "dont.link",
    text: { en: "Don't click the link.", ms: "Jangan klik pautan itu." },
    reason: {
      en: "It can steal logins or install malware.",
      ms: "Ia boleh mencuri log masuk atau memasang perisian hasad.",
    },
  },
  {
    id: "dont.reply",
    text: { en: "Don't reply or confirm anything.", ms: "Jangan balas atau sahkan apa-apa." },
    reason: {
      en: "It proves your number is active and invites more attacks.",
      ms: "Ia membuktikan nombor anda aktif dan mengundang lebih banyak serangan.",
    },
  },
  {
    id: "dont.call",
    text: { en: "Don't call the number in the message.", ms: "Jangan hubungi nombor dalam mesej." },
    reason: {
      en: "It can connect you to the scammer.",
      ms: "Ia boleh menghubungkan anda dengan penipu.",
    },
  },
  {
    id: "dont.otp",
    text: {
      en: "Don't share an OTP/TAC, PIN or password.",
      ms: "Jangan kongsi OTP/TAC, PIN atau kata laluan.",
    },
    reason: {
      en: "This lets them take over your account or approve payments.",
      ms: "Ini membolehkan mereka mengambil alih akaun anda atau meluluskan pembayaran.",
    },
  },
  {
    id: "dont.money",
    text: {
      en: "Don't transfer money or buy gift cards.",
      ms: "Jangan pindahkan wang atau beli kad hadiah.",
    },
    reason: {
      en: "Payments are hard or impossible to reverse.",
      ms: "Pembayaran sukar atau tidak mungkin dikembalikan.",
    },
  },
  {
    id: "dont.install",
    text: {
      en: "Don't install apps or open files they send.",
      ms: "Jangan pasang aplikasi atau buka fail yang dihantar.",
    },
    reason: {
      en: "They may give remote access to your phone.",
      ms: "Ia mungkin memberi akses jauh kepada telefon anda.",
    },
  },
  {
    id: "dont.forward",
    text: {
      en: "Don't forward the message with a live link.",
      ms: "Jangan majukan mesej dengan pautan yang masih aktif.",
    },
    reason: { en: "Others may click it.", ms: "Orang lain mungkin mengkliknya." },
  },
  {
    id: "dont.delete",
    text: {
      en: "Don't delete the evidence before saving it.",
      ms: "Jangan padam bukti sebelum menyimpannya.",
    },
    reason: { en: "You need it to report.", ms: "Anda memerlukannya untuk membuat laporan." },
  },
  {
    id: "dont.rush",
    text: {
      en: "Don't be rushed by threats or deadlines.",
      ms: "Jangan terburu-buru kerana ancaman atau had masa.",
    },
    reason: { en: "Urgency is a pressure tactic.", ms: "Desakan masa ialah taktik tekanan." },
  },
  {
    id: "dont.shame",
    text: { en: "Don't feel ashamed.", ms: "Jangan rasa malu." },
    reason: {
      en: "Scammers target everyone, and delay increases the damage.",
      ms: "Penipu menyasarkan semua orang, dan kelewatan menambah kerosakan.",
    },
  },
];

export const BRANCHES: BranchDef[] = [
  {
    id: "clicked",
    question: { en: "Did you click the link?", ms: "Adakah anda mengklik pautan itu?" },
    steps: [
      {
        id: "clicked.close",
        text: { en: "Close the page now.", ms: "Tutup halaman itu sekarang." },
        reason: {
          en: "The page may still be collecting what you type.",
          ms: "Halaman itu mungkin masih mengumpul apa yang anda taip.",
        },
      },
      {
        id: "clicked.clear",
        text: {
          en: "Clear your browser data and close the browser.",
          ms: "Kosongkan data pelayar dan tutup pelayar.",
        },
        reason: {
          en: "This removes saved form data and cookies from the page.",
          ms: "Ini membuang data borang dan kuki yang disimpan oleh halaman itu.",
        },
      },
      {
        id: "clicked.scan",
        text: { en: "Run a device security scan.", ms: "Jalankan imbasan keselamatan peranti." },
        reason: {
          en: "It checks for malware the page may have installed.",
          ms: "Ia menyemak perisian hasad yang mungkin dipasang oleh halaman itu.",
        },
      },
      {
        id: "clicked.passwords",
        text: {
          en: "Change passwords for any site you visited.",
          ms: "Tukar kata laluan untuk mana-mana laman yang anda lawati.",
        },
        reason: {
          en: "If the page copied your login, the old password is no longer safe.",
          ms: "Jika halaman itu menyalin log masuk anda, kata laluan lama tidak lagi selamat.",
        },
      },
    ],
  },
  {
    id: "password",
    question: { en: "Did you enter a password?", ms: "Adakah anda memasukkan kata laluan?" },
    steps: [
      {
        id: "password.change",
        text: { en: "Change that password at once.", ms: "Tukar kata laluan itu dengan segera." },
        reason: { en: "The scammer may already have it.", ms: "Penipu mungkin sudah memilikinya." },
      },
      {
        id: "password.2fa",
        text: {
          en: "Turn on two-factor authentication.",
          ms: "Aktifkan pengesahan dua faktor.",
        },
        reason: {
          en: "A second check makes a stolen password less useful.",
          ms: "Semakan kedua menjadikan kata laluan yang dicuri kurang berguna.",
        },
      },
      {
        id: "password.devices",
        text: {
          en: "Check for unknown devices and forwarding rules.",
          ms: "Semak peranti yang tidak dikenali dan peraturan pemajuan.",
        },
        reason: {
          en: "Attackers keep access through devices and email rules.",
          ms: "Penyerang mengekalkan akses melalui peranti dan peraturan e-mel.",
        },
      },
    ],
  },
  {
    id: "bank_details",
    question: {
      en: "Did you share bank or card details?",
      ms: "Adakah anda berkongsi butiran bank atau kad?",
    },
    steps: [
      {
        id: "bank.freeze",
        text: {
          en: "Call your bank's official number to freeze the card or account.",
          ms: "Hubungi nombor rasmi bank anda untuk menyekat kad atau akaun.",
        },
        reason: {
          en: "Use the number on your card, not the one in the message.",
          ms: "Gunakan nombor pada kad anda, bukan nombor dalam mesej.",
        },
      },
      {
        id: "bank.transactions",
        text: {
          en: "Check recent transactions and report anything you do not recognise.",
          ms: "Semak transaksi terkini dan laporkan apa-apa yang anda tidak kenali.",
        },
        reason: {
          en: "Fast reports can stop more payments.",
          ms: "Laporan pantas boleh menghentikan lebih banyak pembayaran.",
        },
      },
    ],
  },
  {
    id: "otp_or_money",
    question: {
      en: "Did you share an OTP/TAC or send money?",
      ms: "Adakah anda berkongsi OTP/TAC atau menghantar wang?",
    },
    steps: [
      {
        id: "money.call",
        text: {
          en: "Call your bank immediately and say you were scammed.",
          ms: "Hubungi bank anda dengan segera dan katakan anda telah ditipu.",
        },
        reason: {
          en: "Speed matters because payments can sometimes be stopped.",
          ms: "Kepantasan penting kerana pembayaran kadangkala boleh dihentikan.",
        },
      },
      {
        id: "money.freeze",
        text: {
          en: "Ask them to freeze online banking and block the card.",
          ms: "Minta mereka membekukan perbankan dalam talian dan menyekat kad.",
        },
        reason: { en: "This limits further loss.", ms: "Ini mengehadkan kerugian selanjutnya." },
      },
      {
        id: "money.report",
        text: {
          en: "Report to the NSRC at 997 and make a police report.",
          ms: "Laporkan kepada NSRC di 997 dan buat laporan polis.",
        },
        reason: {
          en: "A fast report helps recovery and tracking.",
          ms: "Laporan pantas membantu pemulihan dan pengesanan.",
        },
      },
    ],
  },
  {
    id: "installed",
    question: {
      en: "Did you install an app or open a file?",
      ms: "Adakah anda memasang aplikasi atau membuka fail?",
    },
    steps: [
      {
        id: "installed.offline",
        text: { en: "Go offline now.", ms: "Putuskan sambungan internet sekarang." },
        reason: {
          en: "It stops the app from sending data or receiving commands.",
          ms: "Ia menghentikan aplikasi daripada menghantar data atau menerima arahan.",
        },
      },
      {
        id: "installed.remove",
        text: { en: "Remove the app or file.", ms: "Buang aplikasi atau fail itu." },
        reason: { en: "Do not open it again.", ms: "Jangan buka semula." },
      },
      {
        id: "installed.scan",
        text: {
          en: "Scan the device from another device or a repair shop.",
          ms: "Imbas peranti itu dari peranti lain atau kedai pembaikan.",
        },
        reason: {
          en: "Some malware hides from the phone's own scanner.",
          ms: "Sesetengah perisian hasad menyembunyikan diri daripada pengimbas telefon itu sendiri.",
        },
      },
      {
        id: "installed.passwords",
        text: {
          en: "Change passwords from another device.",
          ms: "Tukar kata laluan dari peranti lain.",
        },
        reason: { en: "Your phone may still be watched.", ms: "Telefon anda mungkin masih dipantau." },
      },
    ],
  },
];

export const CONTACTS: ContactDef[] = [
  {
    id: "nsrc",
    name: "National Scam Response Centre (NSRC)",
    phone: "997",
    website: "https://www.malaysia.gov.my/en/topics/nsrc-997-hotline",
    lastVerified: "2026-12-09",
    sources: [
      "https://www.malaysia.gov.my/en/topics/nsrc-997-hotline",
      "https://www.bnm.gov.my/financial-consumers/scams-and-fraud/",
    ],
    types: [
      "bank_phishing",
      "investment",
      "job",
      "romance",
      "authority_impersonation",
      "general",
    ],
  },
  {
    id: "ccid",
    name: "PDRM Commercial Crime (CCID / Semak Mule)",
    website: "https://semakmule.rmp.gov.my",
    lastVerified: "2026-12-09",
    sources: [
      "https://semakmule.rmp.gov.my",
      "https://www.malaysia.gov.my/en/topics/scammer-account-verification-portal",
    ],
    types: [
      "bank_phishing",
      "parcel_delivery",
      "investment",
      "job",
      "romance",
      "authority_impersonation",
      "general",
    ],
  },
  {
    id: "bnm",
    name: "Bank Negara Malaysia (BNMTELELINK)",
    phone: "1-300-88-5465",
    website: "https://www.bnm.gov.my",
    lastVerified: "2026-12-09",
    sources: ["https://bnm.gov.my/contact-us", "https://bnm.gov.my/complaint-redress"],
    types: ["bank_phishing", "authority_impersonation", "investment"],
  },
  {
    id: "sc",
    name: "Securities Commission Malaysia",
    phone: "03-6204 8999",
    website: "https://www.sc.com.my",
    lastVerified: "2026-12-09",
    sources: [
      "https://www.sc.com.my/investor-empowerment/scam-meter",
      "https://sc.com.my/ice",
    ],
    types: ["investment"],
  },
  {
    id: "cyber999",
    name: "CyberSecurity Malaysia (Cyber999)",
    phone: "1-300-88-2999",
    website: "https://www.cybersecurity.my",
    lastVerified: "2026-12-09",
    sources: [
      "https://cybersecurity.my/portal-main/services/cyber999-overview",
      "https://mycert.org.my/portal/advisory?id=MA-1254.022025",
    ],
    types: ["tech_support", "general"],
  },
  {
    id: "mcmc",
    name: "MCMC Consumer Care Centre",
    phone: "1-800-188-030",
    website: "https://www.mcmc.gov.my",
    lastVerified: "2026-12-09",
    sources: [
      "https://mcmc.gov.my/en/contact/headquarter",
      "https://mcmc.gov.my/en/faqs/prepaid-registration/mcmc-contact",
    ],
    types: ["general", "tech_support"],
  },
];

export const SCAM_TYPE_PLAYBOOKS: Record<ScamType, ScamTypePlaybook> = {
  bank_phishing: {
    label: { en: "Bank or payment phishing", ms: "Pancingan data bank atau bayaran" },
    stepOrder: ["stop", "bank_official", "evidence", "block", "authorities"],
    focusDontIds: [
      "dont.otp",
      "dont.link",
      "dont.reply",
      "dont.call",
      "dont.money",
      "dont.install",
      "dont.forward",
      "dont.delete",
      "dont.rush",
      "dont.shame",
    ],
    branchOrder: ["bank_details", "otp_or_money", "clicked", "password", "installed"],
    contactIds: ["nsrc", "bnm", "ccid"],
  },
  parcel_delivery: {
    label: { en: "Parcel or delivery scam", ms: "Penipuan bungkusan atau penghantaran" },
    stepOrder: ["stop", "courier_official", "evidence", "block", "authorities"],
    focusDontIds: [
      "dont.link",
      "dont.money",
      "dont.reply",
      "dont.call",
      "dont.otp",
      "dont.install",
      "dont.forward",
      "dont.delete",
      "dont.rush",
      "dont.shame",
    ],
    branchOrder: ["clicked", "bank_details", "otp_or_money", "password", "installed"],
    contactIds: ["nsrc", "ccid"],
  },
  investment: {
    label: { en: "Investment scam", ms: "Penipuan pelaburan" },
    stepOrder: ["stop", "investment_check", "evidence", "block", "authorities"],
    focusDontIds: [
      "dont.money",
      "dont.link",
      "dont.reply",
      "dont.call",
      "dont.otp",
      "dont.install",
      "dont.forward",
      "dont.delete",
      "dont.rush",
      "dont.shame",
    ],
    branchOrder: ["otp_or_money", "bank_details", "clicked", "installed", "password"],
    contactIds: ["sc", "nsrc", "bnm", "ccid"],
  },
  job: {
    label: { en: "Job or task scam", ms: "Penipuan kerja atau tugasan" },
    stepOrder: ["stop", "job_verify", "evidence", "block", "authorities"],
    focusDontIds: [
      "dont.money",
      "dont.install",
      "dont.link",
      "dont.reply",
      "dont.call",
      "dont.otp",
      "dont.forward",
      "dont.delete",
      "dont.rush",
      "dont.shame",
    ],
    branchOrder: ["otp_or_money", "bank_details", "installed", "clicked", "password"],
    contactIds: ["nsrc", "ccid"],
  },
  romance: {
    label: { en: "Romance scam", ms: "Penipuan cinta" },
    stepOrder: ["stop", "romance_support", "evidence", "block", "authorities"],
    focusDontIds: [
      "dont.money",
      "dont.shame",
      "dont.reply",
      "dont.link",
      "dont.call",
      "dont.otp",
      "dont.install",
      "dont.forward",
      "dont.delete",
      "dont.rush",
    ],
    branchOrder: ["otp_or_money", "bank_details", "clicked", "installed", "password"],
    contactIds: ["nsrc", "ccid"],
  },
  authority_impersonation: {
    label: { en: "Authority impersonation", ms: "Penyamaran pihak berkuasa" },
    stepOrder: ["stop", "police_official", "evidence", "block", "authorities"],
    focusDontIds: [
      "dont.money",
      "dont.call",
      "dont.otp",
      "dont.link",
      "dont.reply",
      "dont.install",
      "dont.forward",
      "dont.delete",
      "dont.rush",
      "dont.shame",
    ],
    branchOrder: ["bank_details", "otp_or_money", "clicked", "installed", "password"],
    contactIds: ["nsrc", "ccid", "bnm"],
  },
  tech_support: {
    label: { en: "Tech support scam", ms: "Penipuan sokongan teknikal" },
    stepOrder: ["stop", "tech_disconnect", "evidence", "official", "authorities"],
    focusDontIds: [
      "dont.install",
      "dont.link",
      "dont.call",
      "dont.otp",
      "dont.money",
      "dont.reply",
      "dont.forward",
      "dont.delete",
      "dont.rush",
      "dont.shame",
    ],
    branchOrder: ["installed", "password", "bank_details", "otp_or_money", "clicked"],
    contactIds: ["cyber999", "nsrc", "mcmc"],
  },
  general: {
    label: { en: "Other scam pattern", ms: "Corak penipuan lain" },
    stepOrder: ["stop", "evidence", "block", "official", "authorities"],
    focusDontIds: [
      "dont.link",
      "dont.reply",
      "dont.call",
      "dont.otp",
      "dont.money",
      "dont.install",
      "dont.forward",
      "dont.delete",
      "dont.rush",
      "dont.shame",
    ],
    contactIds: ["nsrc", "ccid", "mcmc"],
  },
};

export const SAFE_SCAM_TYPE: LocalizedText = {
  en: "No scam pattern detected",
  ms: "Tiada corak penipuan dikesan",
};

export const UNKNOWN_SCAM_TYPE: LocalizedText = {
  en: "Not enough evidence",
  ms: "Bukti tidak mencukupi",
};

export const SAFE_REMINDERS: LocalizedText[] = [
  {
    en: "No strong scam signs were found. That is not a guarantee.",
    ms: "Tiada tanda penipuan kuat ditemui. Itu bukan jaminan.",
  },
  {
    en: "Still check unexpected messages through an official app or number.",
    ms: "Tetap semak mesej yang tidak dijangka melalui aplikasi atau nombor rasmi.",
  },
  {
    en: "Never share an OTP/TAC, PIN or password, even with someone who sounds official.",
    ms: "Jangan kongsi OTP/TAC, PIN atau kata laluan, walaupun dengan seseorang yang kedengaran rasmi.",
  },
];

export const COULD_NOT_CHECK = {
  summary: {
    en: "We could not finish the check. That does not mean the message is safe. Treat it as unverified.",
    ms: "Kami tidak dapat menyelesaikan semakan. Itu tidak bermakna mesej itu selamat. Anggap ia belum disahkan.",
  },
  steps: ["stop", "evidence", "official", "authorities"],
  dontIds: ["dont.link", "dont.reply", "dont.otp", "dont.money"],
};

export const VERDICT_LABELS: Record<"low" | "medium" | "high", LocalizedText> = {
  low: { en: "Low risk", ms: "Risiko rendah" },
  medium: { en: "Suspicious", ms: "Mencurigakan" },
  high: { en: "Likely scam", ms: "Berkemungkinan penipuan" },
};

export const REPORT_LABELS = {
  en: {
    title: "Crab Catcher report summary",
    verdict: "Verdict",
    scamType: "Scam type",
    sender: "Sender",
    message: "Message (links defanged)",
    links: "Links",
    reasons: "Reasons",
    doNow: "Do this now",
    stayCareful: "Stay careful",
  },
  ms: {
    title: "Ringkasan laporan Crab Catcher",
    verdict: "Keputusan",
    scamType: "Jenis penipuan",
    sender: "Pengirim",
    message: "Mesej (pautan dipatahkan)",
    links: "Pautan",
    reasons: "Sebab",
    doNow: "Lakukan sekarang",
    stayCareful: "Kekal berhati-hati",
  },
} as const;
