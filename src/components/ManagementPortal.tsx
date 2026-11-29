import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Printer,
  Search,
  Settings,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  ActivityLogRecord,
  AdmissionRecord,
  AdmissionStatus,
  AnnouncementRecord,
  ArticleRecord,
  AttendanceRecord,
  AttendanceStatus,
  CertificationCandidateRecord,
  CertificationDocumentRecord,
  CertificationResultRecord,
  CertificationStage,
  ClassRecord,
  EvaluationRecord,
  ExpenseRecord,
  GalleryRecord,
  IncomeRecord,
  InstitutionSettingsRecord,
  InternalModuleId,
  InvoiceRecord,
  MemorizationRecord,
  MemorizationTargetRecord,
  PaymentRecord,
  ProgramRecord,
  RoleCode,
  ScheduleRecord,
  SetoranType,
  StudentRecord,
  TeacherRecord,
} from '../types/domain';
import {
  calculateFinanceSummary,
  calculateStudent5JuzProgress,
  evaluateRecitationGrade,
  getAllowedModulesForRole,
} from '../utils/tahfidzLogic';

export interface WorkspaceData {
  currentUser: {
    userId: string;
    username: string;
    role: RoleCode;
    fullName: string;
    linkedStudentId?: string;
    linkedParentId?: string;
    linkedTeacherId?: string;
  };
  users: {
    id: string;
    username: string;
    email: string;
    role_code: RoleCode;
    full_name: string;
    status: string;
  }[];
  students: StudentRecord[];
  teachers: TeacherRecord[];
  programs: ProgramRecord[];
  classes: ClassRecord[];
  schedules: ScheduleRecord[];
  admissions: AdmissionRecord[];
  attendance: AttendanceRecord[];
  memorization_records: MemorizationRecord[];
  memorization_targets: MemorizationTargetRecord[];
  evaluations: EvaluationRecord[];
  certification_candidates: CertificationCandidateRecord[];
  certification_documents: CertificationDocumentRecord[];
  certification_results: CertificationResultRecord[];
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  income: IncomeRecord[];
  expenses: ExpenseRecord[];
  announcements: AnnouncementRecord[];
  articles: ArticleRecord[];
  galleries: GalleryRecord[];
  institution_settings: InstitutionSettingsRecord[];
  activity_logs: ActivityLogRecord[];
}

interface ManagementPortalProps {
  workspace: WorkspaceData;
  activeModule: InternalModuleId;
  onSelectModule: (mod: InternalModuleId) => void;
  onSwitchToPublic: () => void;
  onLogout: () => void;
  onQuickSwitchRole: (role: RoleCode) => Promise<void>;
  apiRequest: <T = unknown>(
    path: string,
    options?: RequestInit
  ) => Promise<T>;
  onRefreshWorkspace: () => Promise<void>;
}

const ALL_CERTIFICATION_STAGES: CertificationStage[] = [
  '1. Terdaftar',
  '2. Asesmen Awal',
  '3. Pembinaan',
  '4. Menyelesaikan Target Hafalan',
  '5. Evaluasi Internal',
  '6. Siap Mengikuti Ujian',
  '7. Administrasi Sertifikasi',
  '8. Terdaftar pada Penyelenggara',
  '9. Mengikuti Ujian',
  '10. Lulus / Tidak Lulus',
  '11. Sertifikat Terverifikasi',
];

const MODULE_META: {
  id: InternalModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview Eksekutif', icon: LayoutDashboard },
  { id: 'admission', label: 'Penerimaan Santri', icon: UserPlus },
  { id: 'students', label: 'Data Santri', icon: Users },
  { id: 'teachers', label: 'Data Pengajar', icon: UserCheck },
  { id: 'programs', label: 'Program Lembaga', icon: BookOpen },
  { id: 'classes', label: 'Kelas & Halaqah', icon: GraduationCap },
  { id: 'schedules', label: 'Jadwal & Kalender', icon: Calendar },
  { id: 'attendance', label: 'Absensi Harian', icon: ClipboardCheck },
  { id: 'academic', label: 'Evaluasi Akademik', icon: FileText },
  { id: 'tahfidz', label: 'Tahfidz & 5 Juz', icon: BookOpen },
  { id: 'certification', label: 'Sertifikasi Madinah', icon: Award },
  { id: 'finance', label: 'Keuangan & SPP', icon: Wallet },
  { id: 'announcements', label: 'Pengumuman', icon: Bell },
  { id: 'cms', label: 'CMS Website & Artikel', icon: Globe },
  { id: 'reports', label: 'Laporan & Analitik', icon: BarChart3 },
  { id: 'users', label: 'Manajemen Pengguna', icon: Shield },
  { id: 'settings', label: 'Pengaturan & Audit', icon: Settings },
];

export const ManagementPortal: React.FC<ManagementPortalProps> = ({
  workspace,
  activeModule,
  onSelectModule,
  onSwitchToPublic,
  onLogout,
  onQuickSwitchRole,
  apiRequest,
  onRefreshWorkspace,
}) => {
  const { currentUser } = workspace;
  const allowedModules = useMemo(
    () => getAllowedModulesForRole(currentUser.role),
    [currentUser.role]
  );

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Filters & search state
  const [studentSearch, setStudentSearch] = useState('');
  const [studentProgramFilter, setStudentProgramFilter] = useState('ALL');
  const [admissionFilter, setAdmissionFilter] = useState('ALL');

  // Forms state
  const [newStudentForm, setNewStudentForm] = useState({
    full_name: '',
    gender: 'Laki-laki',
    birth_place: 'Bandung',
    birth_date: '2012-06-15',
    phone_whatsapp: '081234567890',
    guardian_name: '',
    guardian_whatsapp: '081298765432',
    program_id: workspace.programs[0]?.id || 'prog-madinah-5juz',
    class_id: workspace.classes[0]?.id || 'cls-1',
    teacher_id: workspace.teachers[0]?.id || 'tea-1',
    target_juz: 5,
  });

  const [newTeacherForm, setNewTeacherForm] = useState({
    full_name: '',
    role_title: 'Musyrif Tahfidz & Talaqqi',
    phone_whatsapp: '081288997766',
    competency: 'Hafidz 30 Juz & Sanad Tajwid',
    teaching_experience: '6 Tahun',
    sanad_certification: "Ijazah Sanad Hafsh 'an 'Ashim",
  });

  const [attendanceForm, setAttendanceForm] = useState({
    student_id: workspace.students[0]?.id || 'stu-1',
    date: '2026-11-28',
    attendance_status: 'Hadir' as AttendanceStatus,
    notes: 'Hadir tepat waktu dan mengikuti halaqah.',
  });

  const [setoranForm, setSetoranForm] = useState({
    student_id: workspace.students[0]?.id || 'stu-1',
    date: '2026-11-28',
    surah_name: 'Al-Mulk',
    surah_number: 67,
    ayah_start: 1,
    ayah_end: 30,
    juz_number: 29,
    setoran_type: 'Ziyadah' as SetoranType,
    fluency_score: 94,
    tajwid_score: 92,
    makhraj_score: 90,
    teacher_notes: 'Bacaan lancar, mad dan ghunnah terjaga dengan baik.',
    is_juz_completed: true,
  });

  const [evalForm, setEvalForm] = useState({
    student_id: workspace.students[0]?.id || 'stu-1',
    juz_evaluated: 27,
    evaluation_type: 'Ujian Juz Internal',
    total_score: 91,
    evaluator_notes: 'Lulus ujian evaluasi internal Juz 27 sekali duduk.',
  });

  const [docForm, setDocForm] = useState({
    candidate_id: workspace.certification_candidates[0]?.id || 'cand-1',
    document_type: 'Dokumen Administrasi Internal',
    document_title: '',
    file_reference: 'BERKAS-KANDIDAT-2026.pdf',
    verification_status: 'Terverifikasi',
  });

  const [invoiceForm, setInvoiceForm] = useState({
    student_id: workspace.students[0]?.id || 'stu-1',
    invoice_type: 'SPP Bulanan',
    title: 'SPP Desember 2026',
    amount: 550000,
    due_date: '2026-12-10',
    period_month: '2026-12',
  });

  const [ledgerForm, setLedgerForm] = useState({
    type: 'income' as 'income' | 'expense',
    category: 'Infak Pendidikan',
    title: '',
    amount: 1000000,
    recipient: 'Kas Operasional Lembaga',
    notes: '',
  });

  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    category: 'Pengumuman Akademik',
    content: '',
    is_pinned: true,
  });

  const [articleForm, setArticleForm] = useState({
    title: '',
    category: 'Tahfidz',
    content: '',
  });

  const currentSettings = workspace.institution_settings[0];
  const [settingsForm, setSettingsForm] = useState({
    institution_name: currentSettings?.institution_name || 'TPQ Tahfidz Al Bayan',
    tagline: currentSettings?.tagline || '',
    hero_headline: currentSettings?.hero_headline || '',
    whatsapp_number: currentSettings?.whatsapp_number || '6281288990011',
    email: currentSettings?.email || '',
    address: currentSettings?.address || '',
    legal_permit_number: currentSettings?.legal_permit_number || '',
    madinah_organizer_partner: currentSettings?.madinah_organizer_partner || '',
  });

  const showNotice = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackBanner({ type, text });
  };

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  // Computed Summaries
  const financeSummary = useMemo(
    () =>
      calculateFinanceSummary(
        workspace.invoices,
        workspace.payments,
        workspace.income,
        workspace.expenses
      ),
    [
      workspace.invoices,
      workspace.payments,
      workspace.income,
      workspace.expenses,
    ]
  );

  const studentProgressMap = useMemo(() => {
    const map: Record<
      string,
      ReturnType<typeof calculateStudent5JuzProgress>
    > = {};
    for (const st of workspace.students) {
      const stRecords = workspace.memorization_records.filter(
        (r) => r.student_id === st.id
      );
      const stEvals = workspace.evaluations.filter(
        (e) => e.student_id === st.id
      );
      map[st.id] = calculateStudent5JuzProgress(
        stRecords,
        stEvals,
        st.target_juz || 5
      );
    }
    return map;
  }, [
    workspace.students,
    workspace.memorization_records,
    workspace.evaluations,
  ]);

  const filteredStudents = useMemo(() => {
    return workspace.students.filter((s) => {
      if (s.status !== 'active') return false;
      const matchesQuery =
        s.full_name.toLowerCase().includes(studentSearch.toLowerCase()) ||
        s.nis.toLowerCase().includes(studentSearch.toLowerCase());
      const matchesProg =
        studentProgramFilter === 'ALL' ||
        s.program_id === studentProgramFilter;
      return matchesQuery && matchesProg;
    });
  }, [workspace.students, studentSearch, studentProgramFilter]);

  const filteredAdmissions = useMemo(() => {
    return workspace.admissions.filter((a) => {
      if (admissionFilter === 'ALL') return true;
      return a.admission_status === admissionFilter;
    });
  }, [workspace.admissions, admissionFilter]);

  const isReadOnlyStudentOrParent =
    currentUser.role === 'SANTRI' || currentUser.role === 'WALI_SANTRI';

  // CSV Export Helper
  const handleExportCsv = (filename: string, rows: Record<string, unknown>[]) => {
    if (!rows.length) {
      showNotice('Tidak ada data untuk diekspor.', 'error');
      return;
    }
    const headers = Object.keys(rows[0]);
    const csvLines = [
      headers.join(','),
      ...rows.map((row) =>
        headers
          .map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotice(`Berhasil mengekspor laporan ${filename}.`);
  };

  // Handlers for Backend Mutations
  const handleUpdateAdmissionStatus = async (
    id: string,
    admission_status: AdmissionStatus
  ) => {
    try {
      await apiRequest(`/api/admissions/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ admission_status }),
      });
      await onRefreshWorkspace();
      showNotice(`Status pendaftar diperbarui menjadi "${admission_status}".`);
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal memperbarui status.',
        'error'
      );
    }
  };

  const handleConvertAdmissionToStudent = async (id: string) => {
    try {
      await apiRequest(`/api/admissions/${id}/convert`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      await onRefreshWorkspace();
      showNotice(
        'Pendaftar resmi diaktifkan menjadi Santri Aktif beserta Nomor Induk Santri (NIS) dan Target Hafalan.'
      );
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal mengaktifkan santri.',
        'error'
      );
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/students', {
        method: 'POST',
        body: JSON.stringify(newStudentForm),
      });
      setNewStudentForm({
        ...newStudentForm,
        full_name: '',
        guardian_name: '',
      });
      await onRefreshWorkspace();
      showNotice('Data santri baru berhasil ditambahkan ke database.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal menambah santri.',
        'error'
      );
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/teachers', {
        method: 'POST',
        body: JSON.stringify(newTeacherForm),
      });
      setNewTeacherForm({ ...newTeacherForm, full_name: '' });
      await onRefreshWorkspace();
      showNotice('Data pengajar/musyrif baru berhasil disimpan.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal menambah pengajar.',
        'error'
      );
    }
  };

  const handleRecordAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/attendance', {
        method: 'POST',
        body: JSON.stringify(attendanceForm),
      });
      await onRefreshWorkspace();
      showNotice('Data kehadiran santri berhasil disimpan.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal menyimpan absensi.',
        'error'
      );
    }
  };

  const handleRecordSetoran = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/tahfidz/setoran', {
        method: 'POST',
        body: JSON.stringify(setoranForm),
      });
      await onRefreshWorkspace();
      const previewGrade = evaluateRecitationGrade(
        setoranForm.fluency_score,
        setoranForm.tajwid_score,
        setoranForm.makhraj_score
      );
      showNotice(
        `Setoran hafalan berhasil dicatat dengan predikat ${previewGrade.grade} (Skor: ${previewGrade.averageScore}).`
      );
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal mencatat setoran.',
        'error'
      );
    }
  };

  const handleRecordEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/tahfidz/evaluations', {
        method: 'POST',
        body: JSON.stringify({
          ...evalForm,
          passed_internal_evaluation: evalForm.total_score >= 80,
        }),
      });
      await onRefreshWorkspace();
      showNotice(
        `Hasil Evaluasi Internal Juz ${evalForm.juz_evaluated} berhasil disimpan dan memperbarui capaian 5 Juz.`
      );
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal menyimpan evaluasi.',
        'error'
      );
    }
  };

  const handleUpdateCandidateStage = async (
    candidateId: string,
    updates: Partial<CertificationCandidateRecord>
  ) => {
    try {
      await apiRequest(`/api/certification/candidates/${candidateId}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      await onRefreshWorkspace();
      showNotice('Status tahapan kandidat Sertifikasi 5 Juz Madinah diperbarui.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal memperbarui kandidat.',
        'error'
      );
    }
  };

  const handleUploadCertDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/certification/documents', {
        method: 'POST',
        body: JSON.stringify(docForm),
      });
      setDocForm({ ...docForm, document_title: '' });
      await onRefreshWorkspace();
      showNotice('Dokumen pemberkasan sertifikasi berhasil ditambahkan.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal mengunggah dokumen.',
        'error'
      );
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/finance/invoices', {
        method: 'POST',
        body: JSON.stringify(invoiceForm),
      });
      await onRefreshWorkspace();
      showNotice('Tagihan santri baru berhasil diterbitkan.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal membuat tagihan.',
        'error'
      );
    }
  };

  const handleVerifyInvoicePayment = async (
    invoiceId: string,
    invoice_status: 'Lunas' | 'Ditolak'
  ) => {
    try {
      await apiRequest(`/api/finance/invoices/${invoiceId}/status`, {
        method: 'PUT',
        body: JSON.stringify({
          invoice_status,
          payment_method: 'Transfer Bank BSI',
        }),
      });
      await onRefreshWorkspace();
      showNotice(
        `Tagihan diverifikasi sebagai "${invoice_status}" dan saldo kas lembaga otomatis diperbarui.`
      );
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal memverifikasi tagihan.',
        'error'
      );
    }
  };

  const handleRecordLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/finance/ledger', {
        method: 'POST',
        body: JSON.stringify(ledgerForm),
      });
      setLedgerForm({ ...ledgerForm, title: '', notes: '' });
      await onRefreshWorkspace();
      showNotice('Transaksi buku kas lembaga berhasil disimpan.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal mencatat transaksi kas.',
        'error'
      );
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/announcements', {
        method: 'POST',
        body: JSON.stringify(announcementForm),
      });
      setAnnouncementForm({ ...announcementForm, title: '', content: '' });
      await onRefreshWorkspace();
      showNotice('Pengumuman resmi berhasil dipublikasikan.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal membuat pengumuman.',
        'error'
      );
    }
  };

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/cms/articles', {
        method: 'POST',
        body: JSON.stringify(articleForm),
      });
      setArticleForm({ ...articleForm, title: '', content: '' });
      await onRefreshWorkspace();
      showNotice('Artikel baru berhasil diterbitkan ke Website Publik.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal menerbitkan artikel.',
        'error'
      );
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/settings/institution', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      await onRefreshWorkspace();
      showNotice('Pengaturan profil lembaga & CMS berhasil diperbarui.');
    } catch (err: unknown) {
      showNotice(
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.',
        'error'
      );
    }
  };

  const activeModuleMeta =
    MODULE_META.find((m) => m.id === activeModule) || MODULE_META[0];

  const renderSidebarLinks = () => (
    <div className="space-y-1">
      {MODULE_META.filter((m) => allowedModules.includes(m.id)).map((mod) => {
        const Icon = mod.icon;
        const isActive = activeModule === mod.id;
        return (
          <button
            key={mod.id}
            type="button"
            onClick={() => {
              onSelectModule(mod.id);
              setMobileDrawerOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isActive
                ? 'bg-[#087A55] text-white font-semibold'
                : 'text-[#F8F6EF]/80 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{mod.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F6EF] text-[#26332E]">
      {/* DESKTOP SIDEBAR (260px Deep Forest #064E3B) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#064E3B] text-[#F8F6EF] border-r border-[#C6A45B]/20 shrink-0 no-print">
        <div className="p-5 border-b border-white/10">
          <div className="text-base font-bold text-white tracking-tight">
            TPQ Tahfidz Al Bayan
          </div>
          <div className="text-[11px] text-[#C6A45B] mt-0.5">
            Sistem Informasi & Manajemen Tahfidz
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">{renderSidebarLinks()}</div>

        <div className="p-4 border-t border-white/10 space-y-2 text-xs">
          <div className="text-white font-semibold truncate">
            {currentUser.fullName}
          </div>
          <div className="text-[#C6A45B] text-[11px] font-mono-tabular">
            Role: {currentUser.role}
          </div>
        </div>
      </aside>

      {/* MOBILE SIDEBAR DRAWER */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative w-64 bg-[#064E3B] text-[#F8F6EF] flex flex-col z-10">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <span className="font-bold text-sm text-white">
                TPQ Tahfidz Al Bayan
              </span>
              <button
                type="button"
                aria-label="Tutup menu navigasi"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1 text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {renderSidebarLinks()}
            </div>
          </aside>
        </div>
      )}

      {/* MAIN WORKSPACE CANVAS */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* WORKSPACE TOP HEADER */}
        <header className="bg-white border-b border-[#26332E]/10 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#26332E]/15 text-[#064E3B]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-[#87918A] flex items-center gap-2">
              <span>Portal Internal</span>
              <span aria-hidden="true">/</span>
              <strong className="text-sm font-bold text-[#064E3B]">
                {activeModuleMeta.label}
              </strong>
              <span aria-hidden="true">·</span>
              <span className="hidden sm:inline text-[#087A55]">
                Database Relasional Aktif (Mode Preview)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Role Switcher for Testing all 7 RBAC Roles */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="quick-role-select"
                className="text-xs text-[#87918A] hidden sm:inline"
              >
                Uji Peran:
              </label>
              <select
                id="quick-role-select"
                value={currentUser.role}
                onChange={(e) =>
                  onQuickSwitchRole(e.target.value as RoleCode)
                }
                className="px-2.5 py-1.5 text-xs font-semibold text-[#064E3B] bg-[#F8F6EF] border border-[#26332E]/15 rounded-lg focus:outline-none focus:border-[#087A55]"
              >
                <option value="SUPER_ADMIN">1. Super Admin</option>
                <option value="KEPALA_LEMBAGA">2. Kepala Lembaga</option>
                <option value="ADMIN_AKADEMIK">3. Admin Akademik</option>
                <option value="PENGAJAR">4. Pengajar / Musyrif</option>
                <option value="BENDAHARA">5. Bendahara</option>
                <option value="SANTRI">6. Santri Aktif</option>
                <option value="WALI_SANTRI">7. Wali Santri</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onSwitchToPublic}
              className="px-3.5 py-1.5 text-xs font-semibold text-[#064E3B] bg-[#F8F6EF] border border-[#26332E]/15 rounded-lg hover:border-[#087A55] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat Website Publik
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#064E3B] rounded-lg hover:bg-[#087A55] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </header>

        {/* NOTIFICATION BANNER */}
        {feedbackBanner && (
          <div
            role="status"
            className={`mx-6 mt-4 p-3.5 rounded-lg border flex items-center justify-between text-xs font-medium ${
              feedbackBanner.type === 'success'
                ? 'bg-[#087A55]/10 border-[#087A55]/30 text-[#064E3B]'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{feedbackBanner.text}</span>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="text-xs font-bold underline ml-4 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* MODULE CONTENT AREA */}
        <main className="flex-1 p-6 space-y-6 overflow-y-auto">
          {/* ============================================================== */}
          {/* MODULE 1: OVERVIEW EKSEKUTIF / PORTAL SANTRI & WALI            */}
          {/* ============================================================== */}
          {activeModule === 'overview' && (
            <div className="space-y-6">
              {/* Role Context Header */}
              <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#87918A]">
                    <span>Selamat Datang, {currentUser.fullName}</span>
                    <span className="mx-1.5">·</span>
                    <span className="text-[#087A55] font-semibold">
                      Hak Akses: {currentUser.role.replace('_', ' ')}
                    </span>
                  </div>
                  <h1 className="text-2xl font-bold text-[#064E3B] mt-1">
                    {isReadOnlyStudentOrParent
                      ? 'Portal Pantauan Akademik, Tahfidz 5 Juz & SPP Santri'
                      : 'Dashboard Eksekutif TPQ Tahfidz Al Bayan'}
                  </h1>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 text-xs font-semibold text-[#064E3B] bg-[#F8F6EF] border border-[#26332E]/15 rounded-lg hover:border-[#087A55] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak Ringkasan</span>
                  </button>
                </div>
              </div>

              {/* KPI METRICS GRID (10 CORE STATISTICS FROM DB) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                <div className="bg-white p-4 rounded-xl border border-[#26332E]/10">
                  <div className="text-xs text-[#87918A]">Santri Aktif</div>
                  <div className="text-2xl font-bold text-[#064E3B] font-mono-tabular mt-1">
                    {
                      workspace.students.filter((s) => s.status === 'active')
                        .length
                    }
                  </div>
                  <div className="text-[11px] text-[#087A55] mt-0.5">
                    Terdaftar di {workspace.classes.length} Kelas
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-[#26332E]/10">
                  <div className="text-xs text-[#87918A]">
                    Pendaftar Baru / Asesmen
                  </div>
                  <div className="text-2xl font-bold text-[#064E3B] font-mono-tabular mt-1">
                    {workspace.admissions.length}
                  </div>
                  <div className="text-[11px] text-[#87918A] mt-0.5">
                    {
                      workspace.admissions.filter(
                        (a) => a.admission_status === 'Diterima'
                      ).length
                    }{' '}
                    Siap Diaktifkan
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-[#26332E]/10">
                  <div className="text-xs text-[#87918A]">
                    Kandidat 5 Juz Madinah
                  </div>
                  <div className="text-2xl font-bold text-[#087A55] font-mono-tabular mt-1">
                    {workspace.certification_candidates.length}
                  </div>
                  <div className="text-[11px] text-[#87918A] mt-0.5">
                    {
                      workspace.certification_candidates.filter(
                        (c) => c.internal_evaluation_passed
                      ).length
                    }{' '}
                    Lulus Evaluasi Internal
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-[#26332E]/10">
                  <div className="text-xs text-[#87918A]">
                    Kehadiran Tercatat
                  </div>
                  <div className="text-2xl font-bold text-[#064E3B] font-mono-tabular mt-1">
                    {
                      workspace.attendance.filter(
                        (a) => a.attendance_status === 'Hadir'
                      ).length
                    }
                    /{workspace.attendance.length}
                  </div>
                  <div className="text-[11px] text-[#87918A] mt-0.5">
                    Sesi Halaqah Terakhir
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-[#26332E]/10 col-span-2 sm:col-span-1">
                  <div className="text-xs text-[#87918A]">
                    Tagihan Tertunggak
                  </div>
                  <div className="text-lg font-bold text-[#C6A45B] font-mono-tabular mt-1">
                    {formatRupiah(financeSummary.outstandingArrears)}
                  </div>
                  <div className="text-[11px] text-[#87918A] mt-0.5">
                    {financeSummary.paidInvoicesCount} Tagihan Lunas
                  </div>
                </div>
              </div>

              {/* MONITORING PROGRES 5 JUZ PER SANTRI (DISTINGUISHING SUBMITTED VS EVALUATED) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-[#26332E]/10 pb-4">
                    <div>
                      <h2 className="text-base font-bold text-[#064E3B]">
                        Pencapaian Target Hafalan 5 Juz Santri
                      </h2>
                      <p className="text-xs text-[#87918A]">
                        Membedakan Juz yang sudah pernah disetorkan dengan Juz yang telah lulus evaluasi internal.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectModule('tahfidz')}
                      className="text-xs font-semibold text-[#087A55] hover:underline cursor-pointer"
                    >
                      Buka Modul Tahfidz
                    </button>
                  </div>

                  <div className="space-y-4">
                    {workspace.students.map((st) => {
                      const prog = studentProgressMap[st.id];
                      if (!prog) return null;
                      return (
                        <div
                          key={st.id}
                          className="p-4 rounded-lg bg-[#F8F6EF] space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-xs font-mono-tabular text-[#087A55] font-semibold">
                                {st.nis}
                              </span>
                              <span className="mx-1.5">·</span>
                              <strong className="text-sm font-bold text-[#064E3B]">
                                {st.full_name}
                              </strong>
                            </div>
                            <div className="text-xs text-[#87918A] font-mono-tabular">
                              Setor: {prog.juzSubmittedList.length}/{prog.targetJuzCount} Juz · Lulus Evaluasi: {prog.juzPassedEvaluationList.length}/{prog.targetJuzCount} Juz
                            </div>
                          </div>

                          {/* Dual Progress Bars */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#26332E]">
                                Pernah Disetorkan (Juz:{' '}
                                {prog.juzSubmittedList.join(', ') || '-'})
                              </span>
                              <span className="font-mono-tabular font-semibold text-[#064E3B]">
                                {prog.submittedPercentage}%
                              </span>
                            </div>
                            <div className="w-full h-2 bg-white rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#C6A45B]"
                                style={{ width: `${prog.submittedPercentage}%` }}
                              />
                            </div>

                            <div className="flex items-center justify-between text-[11px] pt-1">
                              <span className="text-[#064E3B] font-medium">
                                Lulus Evaluasi Internal (Juz:{' '}
                                {prog.juzPassedEvaluationList.join(', ') || '-'})
                              </span>
                              <span className="font-mono-tabular font-semibold text-[#087A55]">
                                {prog.verifiedEvaluationPercentage}%
                              </span>
                            </div>
                            <div className="w-full h-2 bg-white rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#087A55]"
                                style={{
                                  width: `${prog.verifiedEvaluationPercentage}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* PENGUMUMAN & RIWAYAT SETORAN TERBARU */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#26332E]/10 pb-3">
                      <h2 className="text-base font-bold text-[#064E3B]">
                        Pengumuman Resmi Lembaga
                      </h2>
                      <button
                        type="button"
                        onClick={() => onSelectModule('announcements')}
                        className="text-xs font-semibold text-[#087A55] hover:underline cursor-pointer"
                      >
                        Semua
                      </button>
                    </div>
                    <div className="space-y-3">
                      {workspace.announcements.slice(0, 3).map((ann) => (
                        <div
                          key={ann.id}
                          className="p-3.5 rounded-lg bg-[#F8F6EF] space-y-1"
                        >
                          <div className="text-[11px] text-[#87918A]">
                            <span className="text-[#087A55] font-semibold">
                              {ann.category}
                            </span>
                            <span className="mx-1.5">·</span>
                            <span>{ann.publish_date}</span>
                          </div>
                          <div className="text-xs font-bold text-[#064E3B]">
                            {ann.title}
                          </div>
                          <p className="text-xs text-[#26332E]/80 line-clamp-2">
                            {ann.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* DISTRIBUSI PROGRAM & KEUANGAN SINGKAT */}
                  <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                    <h2 className="text-base font-bold text-[#064E3B]">
                      Distribusi Program Pembelajaran
                    </h2>
                    <div className="space-y-2.5">
                      {workspace.programs.map((prog) => {
                        const count = workspace.students.filter(
                          (s) => s.program_id === prog.id
                        ).length;
                        return (
                          <div
                            key={prog.id}
                            className="flex items-center justify-between text-xs border-b border-[#26332E]/10 pb-2"
                          >
                            <span className="text-[#26332E] font-medium">
                              {prog.name}
                            </span>
                            <span className="font-mono-tabular font-semibold text-[#087A55]">
                              {count} Santri
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 2: ADMISSION MANAGEMENT (PENERIMAAN SANTRI BARU)        */}
          {/* ============================================================== */}
          {activeModule === 'admission' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-[#064E3B]">
                    Manajemen Penerimaan Santri Baru (Admission Workflow)
                  </h1>
                  <p className="text-xs text-[#87918A] mt-0.5">
                    Verifikasi formulir pendaftar, jadwalkan asesmen bacaan, tetapkan kelulusan seleksi, dan aktifkan menjadi Santri Aktif.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter status pendaftaran"
                    value={admissionFilter}
                    onChange={(e) => setAdmissionFilter(e.target.value)}
                    className="px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                  >
                    <option value="ALL">Semua Status ({workspace.admissions.length})</option>
                    <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                    <option value="Asesmen">Asesmen</option>
                    <option value="Diterima">Diterima</option>
                    <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                    <option value="Ditolak">Ditolak</option>
                    <option value="Menjadi Santri Aktif">Menjadi Santri Aktif</option>
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      handleExportCsv(
                        'data-pendaftaran-santri.csv',
                        workspace.admissions.map((a) => ({
                          No_Registrasi: a.registration_number,
                          Nama_Lengkap: a.full_name,
                          Wali: a.guardian_name,
                          WhatsApp: a.phone_whatsapp,
                          Kemampuan_Quran: a.quran_reading_level,
                          Hafalan_Awal_Juz: a.current_memorization_juz,
                          Target_Juz: a.target_memorization_juz,
                          Status: a.admission_status,
                        }))
                      )
                    }
                    className="px-3.5 py-2 text-xs font-semibold text-[#064E3B] bg-[#F8F6EF] border border-[#26332E]/15 rounded-lg hover:border-[#087A55] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ekspor CSV</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#26332E]/10 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#26332E]/10 bg-[#F8F6EF] text-[#064E3B]">
                      <th className="py-3 px-4 font-semibold">No. Registrasi</th>
                      <th className="py-3 px-4 font-semibold">Calon Santri & Wali</th>
                      <th className="py-3 px-4 font-semibold">Profil Al-Qur&apos;an</th>
                      <th className="py-3 px-4 font-semibold">Program Pilihan</th>
                      <th className="py-3 px-4 font-semibold">Status Seleksi</th>
                      <th className="py-3 px-4 font-semibold text-right">
                        Tindakan Verifikasi & Aktivasi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#26332E]/10">
                    {filteredAdmissions.map((adm) => {
                      const progName =
                        workspace.programs.find((p) => p.id === adm.program_id)
                          ?.name || adm.program_id;
                      return (
                        <tr key={adm.id} className="hover:bg-[#F8F6EF]/50">
                          <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[#087A55]">
                            {adm.registration_number}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-[#064E3B]">
                              {adm.full_name}
                            </div>
                            <div className="text-[11px] text-[#87918A]">
                              Wali: {adm.guardian_name} · WA:{' '}
                              <span className="font-mono-tabular">
                                {adm.guardian_whatsapp}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-[#26332E]">
                              {adm.quran_reading_level}
                            </div>
                            <div className="text-[11px] text-[#87918A] font-mono-tabular">
                              Hafalan: {adm.current_memorization_juz} Juz → Target{' '}
                              {adm.target_memorization_juz} Juz
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-[#064E3B]">
                            {progName}
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              aria-label={`Ubah status pendaftaran ${adm.full_name}`}
                              value={adm.admission_status}
                              onChange={(e) =>
                                handleUpdateAdmissionStatus(
                                  adm.id,
                                  e.target.value as AdmissionStatus
                                )
                              }
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-[#26332E]/20 bg-white text-[#064E3B]"
                            >
                              <option value="Draft">Draft</option>
                              <option value="Menunggu Verifikasi">
                                Menunggu Verifikasi
                              </option>
                              <option value="Asesmen">Asesmen</option>
                              <option value="Diterima">Diterima</option>
                              <option value="Perlu Perbaikan">
                                Perlu Perbaikan
                              </option>
                              <option value="Ditolak">Ditolak</option>
                              <option value="Menjadi Santri Aktif">
                                Menjadi Santri Aktif
                              </option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {adm.converted_student_id ? (
                              <span className="text-xs font-semibold text-[#087A55]">
                                Sudah Aktif di Data Santri
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleConvertAdmissionToStudent(adm.id)
                                }
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors whitespace-nowrap cursor-pointer"
                              >
                                Aktifkan Jadi Santri
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 3: STUDENT MANAGEMENT (DATA SANTRI TERPUSAT)            */}
          {/* ============================================================== */}
          {activeModule === 'students' && (
            <div className="space-y-6">
              {!isReadOnlyStudentOrParent && (
                <form
                  onSubmit={handleCreateStudent}
                  className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                >
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Tambah Santri Aktif Baru
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label
                        htmlFor="new-stu-name"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Nama Lengkap Santri *
                      </label>
                      <input
                        id="new-stu-name"
                        type="text"
                        required
                        value={newStudentForm.full_name}
                        onChange={(e) =>
                          setNewStudentForm({
                            ...newStudentForm,
                            full_name: e.target.value,
                          })
                        }
                        placeholder="Nama lengkap santri"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="new-stu-guardian"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Nama Orang Tua / Wali *
                      </label>
                      <input
                        id="new-stu-guardian"
                        type="text"
                        required
                        value={newStudentForm.guardian_name}
                        onChange={(e) =>
                          setNewStudentForm({
                            ...newStudentForm,
                            guardian_name: e.target.value,
                          })
                        }
                        placeholder="Nama ayah/ibu/wali"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="new-stu-prog"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Program Pembelajaran
                      </label>
                      <select
                        id="new-stu-prog"
                        value={newStudentForm.program_id}
                        onChange={(e) =>
                          setNewStudentForm({
                            ...newStudentForm,
                            program_id: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                      >
                        {workspace.programs.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="new-stu-class"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Kelas / Halaqah
                      </label>
                      <select
                        id="new-stu-class"
                        value={newStudentForm.class_id}
                        onChange={(e) =>
                          setNewStudentForm({
                            ...newStudentForm,
                            class_id: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                      >
                        {workspace.classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Simpan Santri Baru</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Student Table & Filter */}
              <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2 flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[#87918A]" />
                    <input
                      type="search"
                      aria-label="Cari nama atau NIS santri"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Cari berdasarkan nama atau NIS (ALB-2026-...)..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Filter program santri"
                      value={studentProgramFilter}
                      onChange={(e) => setStudentProgramFilter(e.target.value)}
                      className="px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                    >
                      <option value="ALL">Semua Program</option>
                      {workspace.programs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        handleExportCsv(
                          'database-santri-albayan.csv',
                          filteredStudents.map((s) => ({
                            NIS: s.nis,
                            Nama_Santri: s.full_name,
                            Gender: s.gender,
                            Wali: s.guardian_name,
                            WhatsApp_Wali: s.guardian_whatsapp,
                            Target_Juz: s.target_juz,
                            Tanggal_Bergabung: s.join_date,
                          }))
                        )
                      }
                      className="px-3.5 py-2 text-xs font-semibold text-[#064E3B] bg-[#F8F6EF] border border-[#26332E]/15 rounded-lg hover:border-[#087A55] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Export Excel / CSV</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#26332E]/10 bg-[#F8F6EF] text-[#064E3B]">
                        <th className="py-3 px-4 font-semibold">ID Santri (NIS)</th>
                        <th className="py-3 px-4 font-semibold">Nama & Wali</th>
                        <th className="py-3 px-4 font-semibold">Program & Kelas</th>
                        <th className="py-3 px-4 font-semibold">Musyrif Pembimbing</th>
                        <th className="py-3 px-4 font-semibold">Progres 5 Juz</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#26332E]/10">
                      {filteredStudents.map((st) => {
                        const prog = workspace.programs.find(
                          (p) => p.id === st.program_id
                        );
                        const cls = workspace.classes.find(
                          (c) => c.id === st.class_id
                        );
                        const tea = workspace.teachers.find(
                          (t) => t.id === st.teacher_id
                        );
                        const summary = studentProgressMap[st.id];
                        return (
                          <tr key={st.id} className="hover:bg-[#F8F6EF]/50">
                            <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[#087A55]">
                              {st.nis}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-[#064E3B]">
                                {st.full_name}
                              </div>
                              <div className="text-[11px] text-[#87918A]">
                                Wali: {st.guardian_name} ({st.guardian_whatsapp})
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-medium text-[#064E3B]">
                                {prog?.name || st.program_id}
                              </div>
                              <div className="text-[11px] text-[#87918A]">
                                {cls?.name || st.class_id}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-[#26332E]">
                              {tea?.full_name || '-'}
                            </td>
                            <td className="py-3.5 px-4 font-mono-tabular">
                              <div className="font-semibold text-[#064E3B]">
                                Setor: {summary?.juzSubmittedList.length || 0}/
                                {st.target_juz} Juz
                              </div>
                              <div className="text-[11px] text-[#087A55]">
                                Lulus Evaluasi:{' '}
                                {summary?.juzPassedEvaluationList.length || 0}/
                                {st.target_juz} Juz
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 4: TEACHER MANAGEMENT (DATA PENGAJAR / MUSYRIF)         */}
          {/* ============================================================== */}
          {activeModule === 'teachers' && (
            <div className="space-y-6">
              {!isReadOnlyStudentOrParent && (
                <form
                  onSubmit={handleCreateTeacher}
                  className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                >
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Tambah Pengajar / Musyrif Baru
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="tea-name"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Nama Lengkap & Gelar *
                      </label>
                      <input
                        id="tea-name"
                        type="text"
                        required
                        value={newTeacherForm.full_name}
                        onChange={(e) =>
                          setNewTeacherForm({
                            ...newTeacherForm,
                            full_name: e.target.value,
                          })
                        }
                        placeholder="Ustadz / Ustadzah..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="tea-role"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Jabatan / Peran Akademik
                      </label>
                      <input
                        id="tea-role"
                        type="text"
                        value={newTeacherForm.role_title}
                        onChange={(e) =>
                          setNewTeacherForm({
                            ...newTeacherForm,
                            role_title: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="tea-sanad"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Sertifikasi & Sanad Al-Qur&apos;an
                      </label>
                      <input
                        id="tea-sanad"
                        type="text"
                        value={newTeacherForm.sanad_certification}
                        onChange={(e) =>
                          setNewTeacherForm({
                            ...newTeacherForm,
                            sanad_certification: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] cursor-pointer"
                    >
                      Simpan Data Pengajar
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {workspace.teachers.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-3"
                  >
                    <div className="text-xs text-[#87918A]">
                      <span className="font-mono-tabular font-semibold text-[#087A55]">
                        {t.nip}
                      </span>
                      <span className="mx-1.5">·</span>
                      <span>{t.teaching_experience}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#064E3B]">
                      {t.full_name}
                    </h3>
                    <div className="text-xs font-medium text-[#087A55]">
                      {t.role_title}
                    </div>
                    <p className="text-xs text-[#26332E]/80">{t.competency}</p>
                    <div className="pt-3 border-t border-[#26332E]/10 text-xs text-[#87918A] space-y-1">
                      <div>Sanad: {t.sanad_certification}</div>
                      <div className="font-mono-tabular">
                        WA: {t.phone_whatsapp}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 5, 6, 7: PROGRAMS, CLASSES & SCHEDULES                  */}
          {/* ============================================================== */}
          {(activeModule === 'programs' ||
            activeModule === 'classes' ||
            activeModule === 'schedules') && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Classes List */}
                <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Daftar Kelas & Halaqah Aktif
                  </h2>
                  <div className="space-y-3">
                    {workspace.classes.map((c) => {
                      const tea = workspace.teachers.find(
                        (t) => t.id === c.teacher_id
                      );
                      const count = workspace.students.filter(
                        (s) => s.class_id === c.id
                      ).length;
                      return (
                        <div
                          key={c.id}
                          className="p-4 rounded-lg bg-[#F8F6EF] flex items-center justify-between gap-4"
                        >
                          <div>
                            <div className="text-xs text-[#87918A]">
                              <span className="font-mono-tabular font-semibold text-[#087A55]">
                                {c.code}
                              </span>
                              <span className="mx-1.5">·</span>
                              <span>Tingkat {c.level}</span>
                              <span className="mx-1.5">·</span>
                              <span>{c.room}</span>
                            </div>
                            <div className="text-sm font-bold text-[#064E3B] mt-0.5">
                              {c.name}
                            </div>
                            <div className="text-xs text-[#26332E]/80 mt-0.5">
                              Musyrif: {tea?.full_name || '-'}
                            </div>
                          </div>
                          <div className="text-right font-mono-tabular text-xs">
                            <div className="font-bold text-[#064E3B]">
                              {count}/{c.capacity}
                            </div>
                            <div className="text-[#87918A]">Santri</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Schedules List */}
                <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Jadwal Pembelajaran & Kalender Halaqah
                  </h2>
                  <div className="space-y-3">
                    {workspace.schedules.map((sch) => {
                      const cls = workspace.classes.find(
                        (c) => c.id === sch.class_id
                      );
                      const tea = workspace.teachers.find(
                        (t) => t.id === sch.teacher_id
                      );
                      return (
                        <div
                          key={sch.id}
                          className="p-4 rounded-lg bg-[#F8F6EF] space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#087A55]">
                              {sch.day_of_week} · {sch.start_time} -{' '}
                              {sch.end_time} WIB
                            </span>
                            <span className="text-[#87918A]">
                              {sch.activity_type}
                            </span>
                          </div>
                          <div className="font-bold text-[#064E3B] text-sm">
                            {cls?.name || sch.class_id}
                          </div>
                          <div className="text-[#87918A]">
                            Pengajar: {tea?.full_name || '-'} · Ruangan:{' '}
                            {sch.room}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 8: ATTENDANCE (ABSENSI HARIAN SANTRI)                   */}
          {/* ============================================================== */}
          {activeModule === 'attendance' && (
            <div className="space-y-6">
              {!isReadOnlyStudentOrParent && (
                <form
                  onSubmit={handleRecordAttendance}
                  className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                >
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Input Absensi Kehadiran Halaqah
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div>
                      <label
                        htmlFor="att-student"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Pilih Santri
                      </label>
                      <select
                        id="att-student"
                        value={attendanceForm.student_id}
                        onChange={(e) =>
                          setAttendanceForm({
                            ...attendanceForm,
                            student_id: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                      >
                        {workspace.students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nis} — {s.full_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="att-date"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Tanggal
                      </label>
                      <input
                        id="att-date"
                        type="date"
                        value={attendanceForm.date}
                        onChange={(e) =>
                          setAttendanceForm({
                            ...attendanceForm,
                            date: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="att-status"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Status Kehadiran
                      </label>
                      <select
                        id="att-status"
                        value={attendanceForm.attendance_status}
                        onChange={(e) =>
                          setAttendanceForm({
                            ...attendanceForm,
                            attendance_status: e.target
                              .value as AttendanceStatus,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                      >
                        <option value="Hadir">Hadir</option>
                        <option value="Izin">Izin</option>
                        <option value="Sakit">Sakit</option>
                        <option value="Terlambat">Terlambat</option>
                        <option value="Alpa">Alpa</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="att-notes"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Catatan Musyrif
                      </label>
                      <input
                        id="att-notes"
                        type="text"
                        value={attendanceForm.notes}
                        onChange={(e) =>
                          setAttendanceForm({
                            ...attendanceForm,
                            notes: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] cursor-pointer"
                    >
                      Simpan Kehadiran
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white rounded-xl border border-[#26332E]/10 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#26332E]/10 bg-[#F8F6EF] text-[#064E3B]">
                      <th className="py-3 px-4 font-semibold">Tanggal</th>
                      <th className="py-3 px-4 font-semibold">Santri</th>
                      <th className="py-3 px-4 font-semibold">Status Kehadiran</th>
                      <th className="py-3 px-4 font-semibold">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#26332E]/10">
                    {workspace.attendance.map((att) => {
                      const st = workspace.students.find(
                        (s) => s.id === att.student_id
                      );
                      return (
                        <tr key={att.id}>
                          <td className="py-3 px-4 font-mono-tabular">
                            {att.date}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#064E3B]">
                            {st?.full_name || att.student_id}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#087A55]">
                            {att.attendance_status}
                          </td>
                          <td className="py-3 px-4 text-[#87918A]">
                            {att.notes}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 9 & 10: TAHFIDZ MANAGEMENT & EVALUASI AKADEMIK 5 JUZ    */}
          {/* ============================================================== */}
          {(activeModule === 'tahfidz' || activeModule === 'academic') && (
            <div className="space-y-6">
              {!isReadOnlyStudentOrParent && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* FORM PENCATATAN SETORAN HAFALAN */}
                  <form
                    onSubmit={handleRecordSetoran}
                    className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#087A55]">
                        Modul Inti Tahfidz
                      </div>
                      <h2 className="text-base font-bold text-[#064E3B]">
                        Catat Setoran Hafalan Baru (Ziyadah / Murajaah / Tasmi&apos;)
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="setoran-student"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Nama Santri
                        </label>
                        <select
                          id="setoran-student"
                          value={setoranForm.student_id}
                          onChange={(e) =>
                            setSetoranForm({
                              ...setoranForm,
                              student_id: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                        >
                          {workspace.students.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.nis} — {s.full_name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="setoran-type"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Jenis Setoran
                        </label>
                        <select
                          id="setoran-type"
                          value={setoranForm.setoran_type}
                          onChange={(e) =>
                            setSetoranForm({
                              ...setoranForm,
                              setoran_type: e.target.value as SetoranType,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                        >
                          <option value="Ziyadah">Hafalan Baru (Ziyadah)</option>
                          <option value="Murajaah">Murajaah</option>
                          <option value="Tasmi'">Tasmi&apos;</option>
                          <option value="Ujian Hafalan">Ujian Hafalan</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="setoran-juz"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Juz Al-Qur&apos;an (1-30)
                        </label>
                        <input
                          id="setoran-juz"
                          type="number"
                          min={1}
                          max={30}
                          value={setoranForm.juz_number}
                          onChange={(e) =>
                            setSetoranForm({
                              ...setoranForm,
                              juz_number: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="setoran-surah"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Nama Surah
                        </label>
                        <input
                          id="setoran-surah"
                          type="text"
                          required
                          value={setoranForm.surah_name}
                          onChange={(e) =>
                            setSetoranForm({
                              ...setoranForm,
                              surah_name: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="setoran-ayah-start"
                            className="block text-xs font-semibold text-[#064E3B] mb-1"
                          >
                            Ayat Awal
                          </label>
                          <input
                            id="setoran-ayah-start"
                            type="number"
                            min={1}
                            value={setoranForm.ayah_start}
                            onChange={(e) =>
                              setSetoranForm({
                                ...setoranForm,
                                ayah_start: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="setoran-ayah-end"
                            className="block text-xs font-semibold text-[#064E3B] mb-1"
                          >
                            Ayat Akhir
                          </label>
                          <input
                            id="setoran-ayah-end"
                            type="number"
                            min={1}
                            value={setoranForm.ayah_end}
                            onChange={(e) =>
                              setSetoranForm({
                                ...setoranForm,
                                ayah_end: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-2 grid grid-cols-3 gap-2">
                        <div>
                          <label
                            htmlFor="score-fluency"
                            className="block text-xs font-semibold text-[#064E3B] mb-1"
                          >
                            Kelancaran (0-100)
                          </label>
                          <input
                            id="score-fluency"
                            type="number"
                            min={0}
                            max={100}
                            value={setoranForm.fluency_score}
                            onChange={(e) =>
                              setSetoranForm({
                                ...setoranForm,
                                fluency_score: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="score-tajwid"
                            className="block text-xs font-semibold text-[#064E3B] mb-1"
                          >
                            Tajwid (0-100)
                          </label>
                          <input
                            id="score-tajwid"
                            type="number"
                            min={0}
                            max={100}
                            value={setoranForm.tajwid_score}
                            onChange={(e) =>
                              setSetoranForm({
                                ...setoranForm,
                                tajwid_score: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="score-makhraj"
                            className="block text-xs font-semibold text-[#064E3B] mb-1"
                          >
                            Makhraj (0-100)
                          </label>
                          <input
                            id="score-makhraj"
                            type="number"
                            min={0}
                            max={100}
                            value={setoranForm.makhraj_score}
                            onChange={(e) =>
                              setSetoranForm({
                                ...setoranForm,
                                makhraj_score: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="setoran-notes"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Catatan Pembinaan Pengajar
                        </label>
                        <input
                          id="setoran-notes"
                          type="text"
                          value={setoranForm.teacher_notes}
                          onChange={(e) =>
                            setSetoranForm({
                              ...setoranForm,
                              teacher_notes: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs text-[#87918A]">
                        Predikat Otomatis:{' '}
                        <strong className="text-[#087A55]">
                          {
                            evaluateRecitationGrade(
                              setoranForm.fluency_score,
                              setoranForm.tajwid_score,
                              setoranForm.makhraj_score
                            ).grade
                          }
                        </strong>
                      </span>
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] cursor-pointer"
                      >
                        Simpan Setoran Hafalan
                      </button>
                    </div>
                  </form>

                  {/* FORM EVALUASI INTERNAL PER JUZ */}
                  <form
                    onSubmit={handleRecordEvaluation}
                    className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <div>
                        <div className="text-xs font-semibold text-[#C6A45B]">
                          Verifikasi Kemutqinan Internal
                        </div>
                        <h2 className="text-base font-bold text-[#064E3B]">
                          Catat Hasil Evaluasi Internal Juz (Syarat Kesiapan 5 Juz)
                        </h2>
                        <p className="text-xs text-[#87918A] mt-0.5">
                          Juz yang dinyatakan lulus di sini akan masuk ke dalam daftar &ldquo;Juz Lulus Evaluasi Internal&rdquo; santri.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="eval-student"
                            className="block text-xs font-semibold text-[#064E3B] mb-1"
                          >
                            Pilih Santri
                          </label>
                          <select
                            id="eval-student"
                            value={evalForm.student_id}
                            onChange={(e) =>
                              setEvalForm({
                                ...evalForm,
                                student_id: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                          >
                            {workspace.students.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.nis} — {s.full_name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="eval-juz"
                            className="block text-xs font-semibold text-[#064E3B] mb-1"
                          >
                            Juz yang Diuji (1-30)
                          </label>
                          <input
                            id="eval-juz"
                            type="number"
                            min={1}
                            max={30}
                            value={evalForm.juz_evaluated}
                            onChange={(e) =>
                              setEvalForm({
                                ...evalForm,
                                juz_evaluated: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="eval-score"
                            className="block text-xs font-semibold text-[#064E3B] mb-1"
                          >
                            Nilai Akhir Ujian (Lulus ≥ 80)
                          </label>
                          <input
                            id="eval-score"
                            type="number"
                            min={0}
                            max={100}
                            value={evalForm.total_score}
                            onChange={(e) =>
                              setEvalForm({
                                ...evalForm,
                                total_score: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="eval-notes"
                            className="block text-xs font-semibold text-[#064E3B] mb-1"
                          >
                            Catatan Penguji Evaluasi Internal
                          </label>
                          <input
                            id="eval-notes"
                            type="text"
                            value={evalForm.evaluator_notes}
                            onChange={(e) =>
                              setEvalForm({
                                ...evalForm,
                                evaluator_notes: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-[#26332E]/10">
                      <span className="text-xs text-[#87918A]">
                        Status:{' '}
                        <strong className="text-[#087A55]">
                          {evalForm.total_score >= 80
                            ? 'Lulus Evaluasi Internal'
                            : 'Perlu Mengulang'}
                        </strong>
                      </span>
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg hover:bg-[#087A55] cursor-pointer"
                      >
                        Simpan Evaluasi Juz
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* RIWAYAT SETORAN HAFALAN */}
              <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                <h2 className="text-base font-bold text-[#064E3B]">
                  Riwayat Setoran Hafalan & Penilaian Tajwid / Makhraj
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#26332E]/10 bg-[#F8F6EF] text-[#064E3B]">
                        <th className="py-3 px-4 font-semibold">Tanggal</th>
                        <th className="py-3 px-4 font-semibold">Santri</th>
                        <th className="py-3 px-4 font-semibold">Jenis & Surah</th>
                        <th className="py-3 px-4 font-semibold">
                          Skor (Kelancaran / Tajwid / Makhraj)
                        </th>
                        <th className="py-3 px-4 font-semibold">Predikat</th>
                        <th className="py-3 px-4 font-semibold">Catatan Musyrif</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#26332E]/10">
                      {workspace.memorization_records.map((rec) => {
                        const st = workspace.students.find(
                          (s) => s.id === rec.student_id
                        );
                        return (
                          <tr key={rec.id} className="hover:bg-[#F8F6EF]/50">
                            <td className="py-3 px-4 font-mono-tabular">
                              {rec.date}
                            </td>
                            <td className="py-3 px-4 font-bold text-[#064E3B]">
                              {st?.full_name || rec.student_id}
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-semibold text-[#087A55]">
                                {rec.setoran_type}
                              </span>{' '}
                              · Juz {rec.juz_number} · {rec.surah_name} (Ayat{' '}
                              {rec.ayah_start}-{rec.ayah_end})
                            </td>
                            <td className="py-3 px-4 font-mono-tabular">
                              {rec.fluency_score} / {rec.tajwid_score} /{' '}
                              {rec.makhraj_score}
                            </td>
                            <td className="py-3 px-4 font-bold text-[#064E3B]">
                              {rec.grade}
                            </td>
                            <td className="py-3 px-4 text-[#87918A]">
                              {rec.teacher_notes}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 11: MADINAH CERTIFICATION MANAGEMENT (11 STAGES)        */}
          {/* ============================================================== */}
          {activeModule === 'certification' && (
            <div className="space-y-6">
              <div className="bg-[#064E3B] text-white rounded-xl p-6 border border-[#C6A45B]/40 space-y-2">
                <div className="text-xs font-semibold text-[#C6A45B]">
                  Kepatuhan Akademik & Pemisahan Kewenangan Sertifikasi
                </div>
                <h1 className="text-xl font-bold">
                  Manajemen Persiapan & Pemberkasan Sertifikasi 5 Juz Madinah
                </h1>
                <p className="text-xs text-white/80 leading-relaxed max-w-4xl">
                  Sistem memisahkan secara tegas antara <strong>Kelulusan Evaluasi Internal TPQ Tahfidz Al Bayan</strong> (Tahap 5–6) dengan <strong>Sertifikat Resmi Pihak Berwenang di Madinah</strong> (Tahap 9–11). Sertifikat hanya dapat dinyatakan resmi setelah peserta mengikuti ujian di Madinah dan sertifikatnya diverifikasi.
                </p>
              </div>

              {/* CANDIDATES CARDS WITH 11 STAGES */}
              <div className="space-y-4">
                {workspace.certification_candidates.map((cand) => {
                  const st = workspace.students.find(
                    (s) => s.id === cand.student_id
                  );
                  const tea = workspace.teachers.find(
                    (t) => t.id === cand.mentor_teacher_id
                  );
                  const docs = workspace.certification_documents.filter(
                    (d) => d.candidate_id === cand.id
                  );

                  return (
                    <div
                      key={cand.id}
                      className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#26332E]/10 pb-4">
                        <div>
                          <div className="text-xs text-[#87918A]">
                            <span className="font-mono-tabular font-bold text-[#087A55]">
                              {cand.candidate_code}
                            </span>
                            <span className="mx-1.5">·</span>
                            <span>
                              Target Juz: {cand.target_juz_list.join(', ')}
                            </span>
                            <span className="mx-1.5">·</span>
                            <span>Pembimbing: {tea?.full_name || '-'}</span>
                          </div>
                          <h2 className="text-lg font-bold text-[#064E3B] mt-0.5">
                            {st?.full_name || cand.student_id}
                          </h2>
                        </div>

                        {!isReadOnlyStudentOrParent && (
                          <div className="flex flex-wrap items-center gap-2">
                            <label
                              htmlFor={`stage-${cand.id}`}
                              className="text-xs text-[#87918A]"
                            >
                              Tahapan (1-11):
                            </label>
                            <select
                              id={`stage-${cand.id}`}
                              value={cand.current_stage}
                              onChange={(e) =>
                                handleUpdateCandidateStage(cand.id, {
                                  current_stage: e.target
                                    .value as CertificationStage,
                                })
                              }
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#26332E]/20 bg-[#F8F6EF] text-[#064E3B]"
                            >
                              {ALL_CERTIFICATION_STAGES.map((stg) => (
                                <option key={stg} value={stg}>
                                  {stg}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="p-3.5 rounded-lg bg-[#F8F6EF]">
                          <div className="text-[#87918A]">
                            1. Status Evaluasi Internal Lembaga
                          </div>
                          <div className="font-bold text-[#064E3B] mt-1">
                            {cand.internal_evaluation_passed
                              ? 'Lulus Evaluasi Internal 5 Juz'
                              : 'Dalam Pembinaan / Evaluasi Bertahap'}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-lg bg-[#F8F6EF]">
                          <div className="text-[#87918A]">
                            2. Status Ujian Resmi di Madinah
                          </div>
                          <div className="font-bold text-[#087A55] mt-1">
                            {cand.official_exam_status}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-lg bg-[#F8F6EF]">
                          <div className="text-[#87918A]">
                            3. Verifikasi Sertifikat Resmi Madinah
                          </div>
                          <div className="font-bold text-[#C6A45B] mt-1">
                            {cand.official_certificate_verified
                              ? 'Sertifikat Resmi Terverifikasi'
                              : 'Belum Terbit (Menunggu Ujian Resmi di Madinah)'}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-[#26332E]/85">
                        <strong>Catatan Evaluasi:</strong> {cand.evaluation_notes}
                      </div>

                      {/* Candidate Documents */}
                      <div className="border-t border-[#26332E]/10 pt-4 space-y-2">
                        <div className="text-xs font-bold text-[#064E3B]">
                          Berkas Administrasi & Sertifikasi ({docs.length} Dokumen)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {docs.map((d) => (
                            <div
                              key={d.id}
                              className="p-3 rounded-lg border border-[#26332E]/10 flex items-center justify-between text-xs"
                            >
                              <div>
                                <div className="font-semibold text-[#064E3B]">
                                  {d.document_title}
                                </div>
                                <div className="text-[11px] text-[#87918A]">
                                  {d.document_type} · {d.file_reference}
                                </div>
                              </div>
                              <span className="font-semibold text-[#087A55]">
                                {d.verification_status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {!isReadOnlyStudentOrParent && (
                <form
                  onSubmit={handleUploadCertDoc}
                  className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                >
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Tambah / Verifikasi Dokumen Kandidat Madinah
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="doc-cand"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Pilih Kandidat
                      </label>
                      <select
                        id="doc-cand"
                        value={docForm.candidate_id}
                        onChange={(e) =>
                          setDocForm({ ...docForm, candidate_id: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                      >
                        {workspace.certification_candidates.map((c) => {
                          const st = workspace.students.find(
                            (s) => s.id === c.student_id
                          );
                          return (
                            <option key={c.id} value={c.id}>
                              {c.candidate_code} — {st?.full_name}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="doc-type"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Jenis Dokumen
                      </label>
                      <select
                        id="doc-type"
                        value={docForm.document_type}
                        onChange={(e) =>
                          setDocForm({
                            ...docForm,
                            document_type: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                      >
                        <option value="Identitas Peserta (KTP/KK/Paspor)">
                          Identitas Peserta (KTP/KK/Paspor)
                        </option>
                        <option value="Dokumen Administrasi Internal">
                          Dokumen Administrasi Internal
                        </option>
                        <option value="Bukti Pendaftaran Penyelenggara">
                          Bukti Pendaftaran Penyelenggara
                        </option>
                        <option value="Bukti Pembayaran Program">
                          Bukti Pembayaran Program
                        </option>
                        <option value="Dokumen Perjalanan">
                          Dokumen Perjalanan
                        </option>
                        <option value="Sertifikat Resmi Madinah">
                          Sertifikat Resmi Madinah
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="doc-title"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Nama / Nomor Dokumen *
                      </label>
                      <input
                        id="doc-title"
                        type="text"
                        required
                        value={docForm.document_title}
                        onChange={(e) =>
                          setDocForm({
                            ...docForm,
                            document_title: e.target.value,
                          })
                        }
                        placeholder="Contoh: Paspor RI No. X123456"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] cursor-pointer"
                    >
                      Simpan Dokumen Kandidat
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 12: FINANCIAL MANAGEMENT (KEUANGAN, SPP & KAS LEMBAGA)  */}
          {/* ============================================================== */}
          {activeModule === 'finance' && (
            <div className="space-y-6">
              {/* Financial Summary Row */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-[#26332E]/10">
                  <div className="text-xs text-[#87918A]">
                    Total Pemasukan Kas
                  </div>
                  <div className="text-xl font-bold text-[#087A55] font-mono-tabular mt-1">
                    {formatRupiah(financeSummary.totalIncome)}
                  </div>
                </div>
                <div className="bg-white p-5 rounded-xl border border-[#26332E]/10">
                  <div className="text-xs text-[#87918A]">
                    Total Pengeluaran Kas
                  </div>
                  <div className="text-xl font-bold text-[#26332E] font-mono-tabular mt-1">
                    {formatRupiah(financeSummary.totalExpenses)}
                  </div>
                </div>
                <div className="bg-white p-5 rounded-xl border border-[#26332E]/10">
                  <div className="text-xs text-[#87918A]">Saldo Kas Bersih</div>
                  <div className="text-xl font-bold text-[#064E3B] font-mono-tabular mt-1">
                    {formatRupiah(financeSummary.cashBalance)}
                  </div>
                </div>
                <div className="bg-white p-5 rounded-xl border border-[#26332E]/10">
                  <div className="text-xs text-[#87918A]">
                    Tunggakan SPP Santri
                  </div>
                  <div className="text-xl font-bold text-[#C6A45B] font-mono-tabular mt-1">
                    {formatRupiah(financeSummary.outstandingArrears)}
                  </div>
                </div>
              </div>

              {!isReadOnlyStudentOrParent && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Create Invoice Form */}
                  <form
                    onSubmit={handleCreateInvoice}
                    className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                  >
                    <h2 className="text-base font-bold text-[#064E3B]">
                      Buat Tagihan Santri Baru
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="inv-student"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Santri
                        </label>
                        <select
                          id="inv-student"
                          value={invoiceForm.student_id}
                          onChange={(e) =>
                            setInvoiceForm({
                              ...invoiceForm,
                              student_id: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                        >
                          {workspace.students.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.nis} — {s.full_name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="inv-amount"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Nominal (Rp)
                        </label>
                        <input
                          id="inv-amount"
                          type="number"
                          required
                          value={invoiceForm.amount}
                          onChange={(e) =>
                            setInvoiceForm({
                              ...invoiceForm,
                              amount: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="inv-title"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Keterangan Tagihan
                        </label>
                        <input
                          id="inv-title"
                          type="text"
                          required
                          value={invoiceForm.title}
                          onChange={(e) =>
                            setInvoiceForm({
                              ...invoiceForm,
                              title: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] cursor-pointer"
                      >
                        Terbitkan Tagihan
                      </button>
                    </div>
                  </form>

                  {/* Cash Ledger Form */}
                  <form
                    onSubmit={handleRecordLedger}
                    className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                  >
                    <h2 className="text-base font-bold text-[#064E3B]">
                      Catat Kas Masuk / Pengeluaran Lembaga
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="led-type"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Jenis Transaksi Kas
                        </label>
                        <select
                          id="led-type"
                          value={ledgerForm.type}
                          onChange={(e) =>
                            setLedgerForm({
                              ...ledgerForm,
                              type: e.target.value as 'income' | 'expense',
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                        >
                          <option value="income">Pemasukan Kas (Donasi / Infak)</option>
                          <option value="expense">Pengeluaran Kas Operasional</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="led-amount"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Nominal (Rp)
                        </label>
                        <input
                          id="led-amount"
                          type="number"
                          required
                          value={ledgerForm.amount}
                          onChange={(e) =>
                            setLedgerForm({
                              ...ledgerForm,
                              amount: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="led-title"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Uraian Transaksi *
                        </label>
                        <input
                          id="led-title"
                          type="text"
                          required
                          value={ledgerForm.title}
                          onChange={(e) =>
                            setLedgerForm({
                              ...ledgerForm,
                              title: e.target.value,
                            })
                          }
                          placeholder="Contoh: Wakaf Mushaf Madinah / Honor Musyrif"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg hover:bg-[#087A55] cursor-pointer"
                      >
                        Simpan ke Buku Kas
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Invoices & Payment Verification Table */}
              <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Daftar Tagihan & Verifikasi Pembayaran Santri
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      handleExportCsv(
                        'laporan-tagihan-spp.csv',
                        workspace.invoices.map((i) => ({
                          No_Invoice: i.invoice_number,
                          Uraian: i.title,
                          Nominal: i.amount,
                          Jatuh_Tempo: i.due_date,
                          Status: i.invoice_status,
                        }))
                      )
                    }
                    className="px-3.5 py-1.5 text-xs font-semibold text-[#064E3B] bg-[#F8F6EF] border border-[#26332E]/15 rounded-lg hover:border-[#087A55] cursor-pointer"
                  >
                    Export CSV Keuangan
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#26332E]/10 bg-[#F8F6EF] text-[#064E3B]">
                        <th className="py-3 px-4 font-semibold">No. Tagihan</th>
                        <th className="py-3 px-4 font-semibold">Santri</th>
                        <th className="py-3 px-4 font-semibold">Uraian Tagihan</th>
                        <th className="py-3 px-4 font-semibold text-right">
                          Nominal
                        </th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        {!isReadOnlyStudentOrParent && (
                          <th className="py-3 px-4 font-semibold text-right">
                            Tindakan Bendahara
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#26332E]/10">
                      {workspace.invoices.map((inv) => {
                        const st = workspace.students.find(
                          (s) => s.id === inv.student_id
                        );
                        return (
                          <tr key={inv.id}>
                            <td className="py-3 px-4 font-mono-tabular font-semibold text-[#087A55]">
                              {inv.invoice_number}
                            </td>
                            <td className="py-3 px-4 font-bold text-[#064E3B]">
                              {st?.full_name || inv.student_id}
                            </td>
                            <td className="py-3 px-4">{inv.title}</td>
                            <td className="py-3 px-4 text-right font-mono-tabular font-semibold">
                              {formatRupiah(inv.amount)}
                            </td>
                            <td className="py-3 px-4 font-semibold text-[#064E3B]">
                              {inv.invoice_status}
                            </td>
                            {!isReadOnlyStudentOrParent && (
                              <td className="py-3 px-4 text-right">
                                {inv.invoice_status !== 'Lunas' ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleVerifyInvoicePayment(
                                        inv.id,
                                        'Lunas'
                                      )
                                    }
                                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] cursor-pointer"
                                  >
                                    Verifikasi Lunas
                                  </button>
                                ) : (
                                  <span className="text-xs text-[#87918A]">
                                    Terverifikasi
                                  </span>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 13 & 14: ANNOUNCEMENTS & CMS                            */}
          {/* ============================================================== */}
          {(activeModule === 'announcements' || activeModule === 'cms') && (
            <div className="space-y-6">
              {!isReadOnlyStudentOrParent && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form
                    onSubmit={handleCreateAnnouncement}
                    className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                  >
                    <h2 className="text-base font-bold text-[#064E3B]">
                      Buat Pengumuman Baru
                    </h2>
                    <div>
                      <label
                        htmlFor="ann-title"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Judul Pengumuman *
                      </label>
                      <input
                        id="ann-title"
                        type="text"
                        required
                        value={announcementForm.title}
                        onChange={(e) =>
                          setAnnouncementForm({
                            ...announcementForm,
                            title: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ann-content"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Isi Pengumuman *
                      </label>
                      <textarea
                        id="ann-content"
                        rows={3}
                        required
                        value={announcementForm.content}
                        onChange={(e) =>
                          setAnnouncementForm({
                            ...announcementForm,
                            content: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] cursor-pointer"
                    >
                      Publikasikan Pengumuman
                    </button>
                  </form>

                  <form
                    onSubmit={handleCreateArticle}
                    className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                  >
                    <h2 className="text-base font-bold text-[#064E3B]">
                      CMS: Terbitkan Artikel Edukasi Website Publik
                    </h2>
                    <div>
                      <label
                        htmlFor="cms-art-title"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Judul Artikel *
                      </label>
                      <input
                        id="cms-art-title"
                        type="text"
                        required
                        value={articleForm.title}
                        onChange={(e) =>
                          setArticleForm({
                            ...articleForm,
                            title: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cms-art-content"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Isi Artikel *
                      </label>
                      <textarea
                        id="cms-art-content"
                        rows={3}
                        required
                        value={articleForm.content}
                        onChange={(e) =>
                          setArticleForm({
                            ...articleForm,
                            content: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg hover:bg-[#087A55] cursor-pointer"
                    >
                      Terbitkan Artikel ke Website
                    </button>
                  </form>
                </div>
              )}

              <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-3">
                <h2 className="text-base font-bold text-[#064E3B]">
                  Daftar Pengumuman Aktif
                </h2>
                {workspace.announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 rounded-lg bg-[#F8F6EF] space-y-1 text-xs"
                  >
                    <div className="text-[#87918A]">
                      <span className="font-semibold text-[#087A55]">
                        {ann.category}
                      </span>
                      <span className="mx-1.5">·</span>
                      <span>{ann.publish_date}</span>
                    </div>
                    <div className="text-sm font-bold text-[#064E3B]">
                      {ann.title}
                    </div>
                    <p className="text-[#26332E]/85 leading-relaxed">
                      {ann.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODULE 15, 16, 17: REPORTS, USERS & SETTINGS + AUDIT LOGS      */}
          {/* ============================================================== */}
          {(activeModule === 'reports' ||
            activeModule === 'users' ||
            activeModule === 'settings') && (
            <div className="space-y-6">
              {/* Export Center */}
              <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                <h2 className="text-base font-bold text-[#064E3B]">
                  Pusat Pelaporan Akademik, Tahfidz 5 Juz & Keuangan
                </h2>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleExportCsv(
                        'laporan-tahfidz-5juz.csv',
                        workspace.students.map((s) => {
                          const p = studentProgressMap[s.id];
                          return {
                            NIS: s.nis,
                            Nama: s.full_name,
                            Juz_Pernah_Disetor:
                              p?.juzSubmittedList.join(' ') || '-',
                            Juz_Lulus_Evaluasi_Internal:
                              p?.juzPassedEvaluationList.join(' ') || '-',
                            Persentase_Evaluasi: `${p?.verifiedEvaluationPercentage || 0}%`,
                          };
                        })
                      )
                    }
                    className="px-4 py-2.5 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Ekspor Rekap Capaian 5 Juz (CSV/Excel)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2.5 text-xs font-semibold text-[#064E3B] bg-[#F8F6EF] border border-[#26332E]/15 rounded-lg hover:border-[#087A55] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Cetak Laporan Resmi (PDF / Print-Ready)</span>
                  </button>
                </div>
              </div>

              {/* Institution Settings Form */}
              {(currentUser.role === 'SUPER_ADMIN' ||
                currentUser.role === 'ADMIN_AKADEMIK') && (
                <form
                  onSubmit={handleSaveSettings}
                  className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4"
                >
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Konfigurasi Identitas Lembaga & CMS Website
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="set-name"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Nama Resmi Lembaga
                      </label>
                      <input
                        id="set-name"
                        type="text"
                        value={settingsForm.institution_name}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            institution_name: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="set-permit"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Nomor SK / Legalitas Kemenag
                      </label>
                      <input
                        id="set-permit"
                        type="text"
                        value={settingsForm.legal_permit_number}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            legal_permit_number: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="set-wa"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Nomor WhatsApp Resmi
                      </label>
                      <input
                        id="set-wa"
                        type="text"
                        value={settingsForm.whatsapp_number}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            whatsapp_number: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="set-partner"
                        className="block text-xs font-semibold text-[#064E3B] mb-1"
                      >
                        Mitra Penyelenggara Ujian Madinah
                      </label>
                      <input
                        id="set-partner"
                        type="text"
                        value={settingsForm.madinah_organizer_partner}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            madinah_organizer_partner: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#26332E]/20"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-5 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] cursor-pointer"
                    >
                      Simpan Pengaturan Lembaga
                    </button>
                  </div>
                </form>
              )}

              {/* Activity Audit Logs */}
              {workspace.activity_logs.length > 0 && (
                <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Audit Log Aktivitas Sistem (activity_logs)
                  </h2>
                  <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
                    {workspace.activity_logs.slice(0, 15).map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-lg bg-[#F8F6EF] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-mono-tabular font-semibold text-[#087A55]">
                            [{log.action}]
                          </span>{' '}
                          <strong className="text-[#064E3B]">
                            {log.actor_name} ({log.actor_role})
                          </strong>{' '}
                          — {log.description}
                        </div>
                        <span className="text-[11px] text-[#87918A] font-mono-tabular shrink-0">
                          {log.created_at.slice(0, 19).replace('T', ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
