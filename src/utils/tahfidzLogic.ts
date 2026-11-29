import {
  EvaluationRecord,
  ExpenseRecord,
  IncomeRecord,
  InternalModuleId,
  InvoiceRecord,
  MemorizationRecord,
  PaymentRecord,
  RecitationGrade,
  RoleCode,
} from '../types/domain';

export interface FiveJuzProgressSummary {
  targetJuzCount: number;
  juzSubmittedList: number[];
  juzPassedEvaluationList: number[];
  juzInMurajaahList: number[];
  submittedPercentage: number;
  verifiedEvaluationPercentage: number;
  isReadyForInternalFinalExam: boolean;
  totalSetoranCount: number;
  latestGrade: RecitationGrade | 'Belum Ada';
}

/**
 * Evaluates a single recitation's weighted score and assigns an official grade.
 * Weights: Fluency (Kelancaran) 40%, Tajwid 35%, Makhraj 25%.
 */
export function evaluateRecitationGrade(
  fluencyScore: number,
  tajwidScore: number,
  makhrajScore: number
): { averageScore: number; grade: RecitationGrade } {
  const clampedFluency = Math.max(0, Math.min(100, fluencyScore));
  const clampedTajwid = Math.max(0, Math.min(100, tajwidScore));
  const clampedMakhraj = Math.max(0, Math.min(100, makhrajScore));

  const weighted =
    clampedFluency * 0.4 + clampedTajwid * 0.35 + clampedMakhraj * 0.25;
  const averageScore = Math.round(weighted * 10) / 10;

  let grade: RecitationGrade = 'Perlu Perbaikan';
  if (averageScore >= 90) {
    grade = 'Mumtaz';
  } else if (averageScore >= 80) {
    grade = 'Jayyid Jiddan';
  } else if (averageScore >= 70) {
    grade = 'Jayyid';
  } else if (averageScore >= 60) {
    grade = 'Maqbul';
  }

  return { averageScore, grade };
}

/**
 * Calculates a student's 5 Juz memorization progress while strictly separating
 * Juz that have merely been submitted (setoran) from Juz that have passed
 * official internal evaluation (lulus evaluasi internal).
 */
export function calculateStudent5JuzProgress(
  records: MemorizationRecord[],
  evaluations: EvaluationRecord[],
  targetJuzCount = 5
): FiveJuzProgressSummary {
  const safeTarget = Math.max(1, targetJuzCount);
  const activeRecords = records.filter((r) => r.status === 'active');
  const activeEvals = evaluations.filter((e) => e.status === 'active');

  const submittedSet = new Set<number>();
  const murajaahSet = new Set<number>();

  for (const rec of activeRecords) {
    if (rec.is_juz_completed || rec.setoran_type === 'Ziyadah' || rec.setoran_type === "Tasmi'") {
      submittedSet.add(rec.juz_number);
    }
    if (rec.setoran_type === 'Murajaah') {
      murajaahSet.add(rec.juz_number);
      submittedSet.add(rec.juz_number);
    }
  }

  const passedEvalSet = new Set<number>();
  for (const ev of activeEvals) {
    if (ev.passed_internal_evaluation) {
      passedEvalSet.add(ev.juz_evaluated);
      submittedSet.add(ev.juz_evaluated);
    }
  }

  const juzSubmittedList = Array.from(submittedSet).sort((a, b) => a - b);
  const juzPassedEvaluationList = Array.from(passedEvalSet).sort((a, b) => a - b);

  // Juz in murajaah are those submitted or explicitly reviewed that haven't passed internal evaluation yet, or are actively being maintained
  const juzInMurajaahList = Array.from(
    new Set([
      ...Array.from(murajaahSet),
      ...juzSubmittedList.filter((j) => !passedEvalSet.has(j)),
    ])
  ).sort((a, b) => a - b);

  const submittedPercentage = Math.min(
    100,
    Math.round((juzSubmittedList.length / safeTarget) * 100)
  );
  const verifiedEvaluationPercentage = Math.min(
    100,
    Math.round((juzPassedEvaluationList.length / safeTarget) * 100)
  );

  const sortedByDate = [...activeRecords].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  return {
    targetJuzCount: safeTarget,
    juzSubmittedList,
    juzPassedEvaluationList,
    juzInMurajaahList,
    submittedPercentage,
    verifiedEvaluationPercentage,
    isReadyForInternalFinalExam: juzPassedEvaluationList.length >= safeTarget,
    totalSetoranCount: activeRecords.length,
    latestGrade: sortedByDate[0]?.grade ?? 'Belum Ada',
  };
}

/**
 * Computes financial summary from invoices, payments, income, and expenses.
 */
export function calculateFinanceSummary(
  invoices: InvoiceRecord[],
  payments: PaymentRecord[],
  income: IncomeRecord[],
  expenses: ExpenseRecord[]
): {
  totalIncome: number;
  totalExpenses: number;
  cashBalance: number;
  outstandingArrears: number;
  pendingVerificationCount: number;
  paidInvoicesCount: number;
} {
  const activeIncome = income.filter((i) => i.status === 'active');
  const activeExpenses = expenses.filter((e) => e.status === 'active');
  const activeInvoices = invoices.filter((inv) => inv.status === 'active');
  const activePayments = payments.filter((p) => p.status === 'active');

  const totalIncome = activeIncome.reduce((sum, item) => sum + item.amount, 0);
  const totalExpenses = activeExpenses.reduce((sum, item) => sum + item.amount, 0);
  const cashBalance = totalIncome - totalExpenses;

  const outstandingArrears = activeInvoices
    .filter((inv) => inv.invoice_status === 'Belum Dibayar' || inv.invoice_status === 'Ditolak')
    .reduce((sum, inv) => sum + inv.amount, 0);

  const pendingVerificationCount = activePayments.filter(
    (p) => p.verification_status === 'Menunggu Verifikasi'
  ).length;

  const paidInvoicesCount = activeInvoices.filter(
    (inv) => inv.invoice_status === 'Lunas'
  ).length;

  return {
    totalIncome,
    totalExpenses,
    cashBalance,
    outstandingArrears,
    pendingVerificationCount,
    paidInvoicesCount,
  };
}

export interface AdmissionInputValidation {
  valid: boolean;
  errors: string[];
}

/**
 * Validates online student admission form input.
 */
export function validateAdmissionInput(input: {
  full_name?: string;
  birth_place?: string;
  birth_date?: string;
  gender?: string;
  address?: string;
  phone_whatsapp?: string;
  guardian_name?: string;
  guardian_whatsapp?: string;
  program_id?: string;
}): AdmissionInputValidation {
  const errors: string[] = [];

  if (!input.full_name || input.full_name.trim().length < 3) {
    errors.push('Nama lengkap calon santri minimal 3 karakter.');
  }
  if (!input.birth_place || input.birth_place.trim().length < 2) {
    errors.push('Tempat lahir wajib diisi.');
  }
  if (!input.birth_date || !/^\d{4}-\d{2}-\d{2}$/.test(input.birth_date)) {
    errors.push('Tanggal lahir wajib diisi dengan format YYYY-MM-DD.');
  }
  if (!input.address || input.address.trim().length < 5) {
    errors.push('Alamat lengkap wajib diisi.');
  }
  if (
    !input.phone_whatsapp ||
    !/^[0-9+\-\s]{9,16}$/.test(input.phone_whatsapp.trim())
  ) {
    errors.push('Nomor WhatsApp aktif tidak valid (9-16 digit).');
  }
  if (!input.guardian_name || input.guardian_name.trim().length < 3) {
    errors.push('Nama lengkap wali santri wajib diisi.');
  }
  if (
    !input.guardian_whatsapp ||
    !/^[0-9+\-\s]{9,16}$/.test(input.guardian_whatsapp.trim())
  ) {
    errors.push('Nomor WhatsApp wali santri tidak valid.');
  }
  if (!input.program_id || input.program_id.trim().length === 0) {
    errors.push('Pilihan program pembelajaran wajib dipilih.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Role-Based Access Control matrix enforcing strict module visibility and backend authorization.
 */
const ROLE_MODULE_MATRIX: Record<RoleCode, InternalModuleId[]> = {
  SUPER_ADMIN: [
    'overview',
    'admission',
    'students',
    'teachers',
    'programs',
    'classes',
    'schedules',
    'attendance',
    'academic',
    'tahfidz',
    'certification',
    'finance',
    'announcements',
    'cms',
    'reports',
    'users',
    'settings',
  ],
  KEPALA_LEMBAGA: [
    'overview',
    'students',
    'teachers',
    'programs',
    'classes',
    'academic',
    'tahfidz',
    'certification',
    'finance',
    'announcements',
    'reports',
  ],
  ADMIN_AKADEMIK: [
    'overview',
    'admission',
    'students',
    'teachers',
    'programs',
    'classes',
    'schedules',
    'attendance',
    'academic',
    'tahfidz',
    'certification',
    'announcements',
    'cms',
    'reports',
  ],
  PENGAJAR: [
    'overview',
    'students',
    'classes',
    'schedules',
    'attendance',
    'academic',
    'tahfidz',
    'certification',
    'announcements',
  ],
  BENDAHARA: [
    'overview',
    'students',
    'finance',
    'announcements',
    'reports',
  ],
  SANTRI: [
    'overview',
    'schedules',
    'attendance',
    'academic',
    'tahfidz',
    'certification',
    'finance',
    'announcements',
  ],
  WALI_SANTRI: [
    'overview',
    'schedules',
    'attendance',
    'academic',
    'tahfidz',
    'certification',
    'finance',
    'announcements',
  ],
};

export function canRoleAccessModule(
  role: RoleCode,
  moduleId: InternalModuleId
): boolean {
  const allowed = ROLE_MODULE_MATRIX[role];
  return Array.isArray(allowed) && allowed.includes(moduleId);
}

export function getAllowedModulesForRole(role: RoleCode): InternalModuleId[] {
  return ROLE_MODULE_MATRIX[role] ?? ['overview'];
}
