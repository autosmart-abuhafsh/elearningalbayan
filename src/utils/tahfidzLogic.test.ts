import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFinanceSummary,
  calculateStudent5JuzProgress,
  canRoleAccessModule,
  evaluateRecitationGrade,
  validateAdmissionInput,
} from './tahfidzLogic';
import {
  EvaluationRecord,
  ExpenseRecord,
  IncomeRecord,
  InvoiceRecord,
  MemorizationRecord,
  PaymentRecord,
} from '../types/domain';

test('evaluateRecitationGrade maps weighted scores to official Arabic categories', () => {
  const mumtaz = evaluateRecitationGrade(95, 92, 90);
  assert.equal(mumtaz.grade, 'Mumtaz');
  assert.ok(mumtaz.averageScore >= 90);

  const jayyidJiddan = evaluateRecitationGrade(85, 82, 80);
  assert.equal(jayyidJiddan.grade, 'Jayyid Jiddan');

  const jayyid = evaluateRecitationGrade(74, 72, 70);
  assert.equal(jayyid.grade, 'Jayyid');

  const maqbul = evaluateRecitationGrade(65, 62, 60);
  assert.equal(maqbul.grade, 'Maqbul');

  const perluPerbaikan = evaluateRecitationGrade(50, 55, 45);
  assert.equal(perluPerbaikan.grade, 'Perlu Perbaikan');
});

test('calculateStudent5JuzProgress distinguishes submitted Juz from passed internal evaluation Juz', () => {
  const records: MemorizationRecord[] = [
    {
      id: 'rec-1',
      student_id: 'stu-1',
      teacher_id: 'tea-1',
      date: '2026-10-01',
      surah_name: 'An-Naba',
      surah_number: 78,
      ayah_start: 1,
      ayah_end: 40,
      juz_number: 30,
      setoran_type: 'Ziyadah',
      fluency_score: 95,
      tajwid_score: 90,
      makhraj_score: 92,
      grade: 'Mumtaz',
      teacher_notes: 'Lancar',
      is_juz_completed: true,
      created_at: '2026-10-01T00:00:00Z',
      updated_at: '2026-10-01T00:00:00Z',
      status: 'active',
    },
    {
      id: 'rec-2',
      student_id: 'stu-1',
      teacher_id: 'tea-1',
      date: '2026-10-15',
      surah_name: 'Al-Mulk',
      surah_number: 67,
      ayah_start: 1,
      ayah_end: 30,
      juz_number: 29,
      setoran_type: 'Ziyadah',
      fluency_score: 88,
      tajwid_score: 84,
      makhraj_score: 85,
      grade: 'Jayyid Jiddan',
      teacher_notes: 'Perkuat mad',
      is_juz_completed: true,
      created_at: '2026-10-15T00:00:00Z',
      updated_at: '2026-10-15T00:00:00Z',
      status: 'active',
    },
    {
      id: 'rec-3',
      student_id: 'stu-1',
      teacher_id: 'tea-1',
      date: '2026-11-01',
      surah_name: 'Al-Mujadilah',
      surah_number: 58,
      ayah_start: 1,
      ayah_end: 22,
      juz_number: 28,
      setoran_type: 'Murajaah',
      fluency_score: 90,
      tajwid_score: 90,
      makhraj_score: 90,
      grade: 'Mumtaz',
      teacher_notes: 'Murajaah rutin',
      is_juz_completed: false,
      created_at: '2026-11-01T00:00:00Z',
      updated_at: '2026-11-01T00:00:00Z',
      status: 'active',
    },
  ];

  const evaluations: EvaluationRecord[] = [
    {
      id: 'ev-1',
      student_id: 'stu-1',
      teacher_id: 'tea-1',
      evaluation_date: '2026-10-10',
      evaluation_type: 'Ujian Juz Internal',
      juz_evaluated: 30,
      total_score: 93,
      grade: 'Mumtaz',
      passed_internal_evaluation: true,
      evaluator_notes: 'Lulus ujian Juz 30',
      created_at: '2026-10-10T00:00:00Z',
      updated_at: '2026-10-10T00:00:00Z',
      status: 'active',
    },
  ];

  const summary = calculateStudent5JuzProgress(records, evaluations, 5);
  assert.deepEqual(summary.juzSubmittedList, [28, 29, 30]);
  assert.deepEqual(summary.juzPassedEvaluationList, [30]);
  assert.equal(summary.submittedPercentage, 60); // 3 of 5 Juz submitted
  assert.equal(summary.verifiedEvaluationPercentage, 20); // 1 of 5 Juz passed internal eval
  assert.equal(summary.isReadyForInternalFinalExam, false);
});

test('validateAdmissionInput rejects incomplete payloads and accepts valid registration data', () => {
  const invalid = validateAdmissionInput({
    full_name: 'A',
    phone_whatsapp: 'abc',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length >= 4);

  const valid = validateAdmissionInput({
    full_name: 'Muhammad Zidan Al-Farisi',
    birth_place: 'Bandung',
    birth_date: '2012-04-15',
    gender: 'Laki-laki',
    address: 'Jl. Dago Asri No. 24, Kota Bandung',
    phone_whatsapp: '081234567890',
    guardian_name: 'H. Ahmad Ridwan',
    guardian_whatsapp: '081298765432',
    program_id: 'prog-madinah-5juz',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.errors.length, 0);
});

test('calculateFinanceSummary computes accurate balance and arrears', () => {
  const invoices: InvoiceRecord[] = [
    {
      id: 'inv-1',
      invoice_number: 'INV-001',
      student_id: 'stu-1',
      invoice_type: 'SPP Bulanan',
      title: 'SPP November',
      amount: 450000,
      due_date: '2026-11-10',
      invoice_status: 'Lunas',
      period_month: '2026-11',
      created_at: '2026-11-01',
      updated_at: '2026-11-02',
      status: 'active',
    },
    {
      id: 'inv-2',
      invoice_number: 'INV-002',
      student_id: 'stu-2',
      invoice_type: 'SPP Bulanan',
      title: 'SPP November',
      amount: 450000,
      due_date: '2026-11-10',
      invoice_status: 'Belum Dibayar',
      period_month: '2026-11',
      created_at: '2026-11-01',
      updated_at: '2026-11-01',
      status: 'active',
    },
  ];
  const payments: PaymentRecord[] = [];
  const income: IncomeRecord[] = [
    {
      id: 'inc-1',
      reference_number: 'INC-001',
      category: 'Pembayaran Santri',
      title: 'SPP Santri',
      amount: 1500000,
      transaction_date: '2026-11-02',
      notes: '',
      created_at: '2026-11-02',
      updated_at: '2026-11-02',
      status: 'active',
    },
  ];
  const expenses: ExpenseRecord[] = [
    {
      id: 'exp-1',
      reference_number: 'EXP-001',
      category: 'Honor Pengajar / Musyrif',
      title: 'Kafalah Musyrif',
      amount: 600000,
      transaction_date: '2026-11-05',
      recipient: 'Ustadz Salman',
      notes: '',
      created_at: '2026-11-05',
      updated_at: '2026-11-05',
      status: 'active',
    },
  ];

  const summary = calculateFinanceSummary(invoices, payments, income, expenses);
  assert.equal(summary.totalIncome, 1500000);
  assert.equal(summary.totalExpenses, 600000);
  assert.equal(summary.cashBalance, 900000);
  assert.equal(summary.outstandingArrears, 450000);
  assert.equal(summary.paidInvoicesCount, 1);
});

test('canRoleAccessModule enforces strict RBAC boundaries', () => {
  assert.equal(canRoleAccessModule('SUPER_ADMIN', 'settings'), true);
  assert.equal(canRoleAccessModule('SUPER_ADMIN', 'finance'), true);
  assert.equal(canRoleAccessModule('PENGAJAR', 'tahfidz'), true);
  assert.equal(canRoleAccessModule('PENGAJAR', 'finance'), false);
  assert.equal(canRoleAccessModule('BENDAHARA', 'finance'), true);
  assert.equal(canRoleAccessModule('BENDAHARA', 'tahfidz'), false);
  assert.equal(canRoleAccessModule('SANTRI', 'users'), false);
  assert.equal(canRoleAccessModule('WALI_SANTRI', 'tahfidz'), true);
});
