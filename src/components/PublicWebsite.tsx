import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AdmissionRecord,
  ArticleRecord,
  GalleryRecord,
  InstitutionSettingsRecord,
  ProgramRecord,
  PublicPageId,
  RoleCode,
  RoleRecord,
  TeacherRecord,
  TestimonialRecord,
} from '../types/domain';

const HERO_IMAGE = '/src/assets/images/hero_quran_learning_1795914349574.jpg';
const MADINAH_IMAGE =
  '/src/assets/images/madinah_nabawi_courtyard_1795914350100.jpg';

export interface PublicBootstrapData {
  settings: InstitutionSettingsRecord;
  statistics: {
    verifiedStudentsCount: number;
    verifiedTeachersCount: number;
    activeProgramsCount: number;
    madinahCandidatesCount: number;
    passedInternal5JuzCount: number;
    totalMemorizationRecordsCount: number;
  };
  programs: ProgramRecord[];
  teachers: TeacherRecord[];
  galleries: GalleryRecord[];
  testimonials: TestimonialRecord[];
  articles: ArticleRecord[];
  roles: RoleRecord[];
  authStatus: {
    isAdminPasswordConfigured: boolean;
    isPreviewSeedMode: boolean;
  };
}

interface PublicWebsiteProps {
  data: PublicBootstrapData;
  activePage: PublicPageId;
  onNavigate: (page: PublicPageId) => void;
  onSubmitAdmission: (payload: Record<string, unknown>) => Promise<AdmissionRecord>;
  onLogin: (payload: {
    usernameOrEmail?: string;
    password?: string;
    roleCode?: RoleCode;
  }) => Promise<void>;
  onClaimAdminPassword: (newPassword: string) => Promise<void>;
  isAuthenticated: boolean;
  onOpenDashboard: () => void;
}

const MADINAH_9_JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Registrasi Peserta',
    desc: 'Pendaftaran calon peserta program melalui sistem penerimaan digital TPQ Tahfidz Al Bayan.',
  },
  {
    step: '02',
    title: 'Asesmen Kemampuan Membaca & Hafalan',
    desc: 'Pemetaan awal makharijul huruf, ketepatan tajwid, dan jumlah hafalan yang telah dimiliki.',
  },
  {
    step: '03',
    title: 'Pembinaan Tahsin & Talaqqi',
    desc: 'Standarisasi bacaan riwayat Hafsh ‘an ‘Ashim bersama musyrif bersanad sebelum target ziyadah.',
  },
  {
    step: '04',
    title: 'Pembinaan Tahfidz 5 Juz',
    desc: 'Setoran hafalan baru (ziyadah) bertahap hingga menyelesaikan target 5 Juz pilihan (Juz 26–30 atau Juz 1–5).',
  },
  {
    step: '05',
    title: "Setoran Berkala & Murajaah Tasmi'",
    desc: 'Pengulangan terstruktur dengan metode Sabqi & Manzil serta sima’an berpasangan.',
  },
  {
    step: '06',
    title: 'Evaluasi Kesiapan Internal',
    desc: 'Ujian tasmi’ 5 Juz di hadapan Dewan Penguji Internal TPQ Tahfidz Al Bayan (standar minimal Jayyid Jiddan).',
  },
  {
    step: '07',
    title: 'Persiapan Administrasi & Keberangkatan',
    desc: 'Verifikasi dokumen paspor, surat izin wali, dan pendaftaran resmi kepada mitra penyelenggara ujian di Madinah.',
  },
  {
    step: '08',
    title: 'Pelaksanaan Setoran di Madinah',
    desc: 'Pelaksanaan ujian setoran hafalan secara langsung di Madinah Al-Munawwarah sesuai jadwal penyelenggara.',
  },
  {
    step: '09',
    title: 'Penerbitan Sertifikat oleh Pihak Berwenang',
    desc: 'Verifikasi hasil kelulusan ujian resmi dan penerbitan syahadah/sertifikat oleh otoritas penguji di Madinah.',
  },
];

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  data,
  activePage,
  onNavigate,
  onSubmitAdmission,
  onLogin,
  onClaimAdminPassword,
  isAuthenticated,
  onOpenDashboard,
}) => {
  const { settings, statistics, programs, teachers, galleries, testimonials, articles } =
    data;

  const [selectedProgramId, setSelectedProgramId] = useState<string>(
    programs[0]?.id || 'prog-madinah-5juz'
  );
  const [selectedArticle, setSelectedArticle] = useState<ArticleRecord | null>(
    null
  );

  // Multi-step admission form state
  const [formStep, setFormStep] = useState<1 | 2 | 3>(1);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedAdmission, setSubmittedAdmission] =
    useState<AdmissionRecord | null>(null);

  const [admissionForm, setAdmissionForm] = useState({
    full_name: '',
    nik: '',
    birth_place: '',
    birth_date: '2012-05-10',
    gender: 'Laki-laki',
    address: '',
    phone_whatsapp: '',
    email: '',
    guardian_name: '',
    guardian_relation: 'Ayah Kandung',
    guardian_whatsapp: '',
    guardian_address: '',
    quran_reading_level: 'Lancar Bertajwid',
    tahsin_history: '',
    tahfidz_experience: '',
    current_memorization_juz: 1,
    target_memorization_juz: 5,
    program_id: programs[0]?.id || 'prog-madinah-5juz',
  });

  // Login form state
  const [loginRole, setLoginRole] = useState<RoleCode>('SUPER_ADMIN');
  const [loginUsername, setLoginUsername] = useState('superadmin');
  const [loginPassword, setLoginPassword] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const selectedProgram =
    programs.find((p) => p.id === selectedProgramId) || programs[0];

  const handleOpenRegistrationForProgram = (programId: string) => {
    setAdmissionForm((prev) => ({ ...prev, program_id: programId }));
    setSubmittedAdmission(null);
    setFormStep(1);
    onNavigate('pendaftaran');
  };

  const handleNextAdmissionStep = () => {
    setFormError(null);
    if (formStep === 1) {
      if (
        admissionForm.full_name.trim().length < 3 ||
        admissionForm.birth_place.trim().length < 2 ||
        admissionForm.address.trim().length < 5 ||
        !/^[0-9+\-\s]{9,16}$/.test(admissionForm.phone_whatsapp.trim())
      ) {
        setFormError(
          'Mohon lengkapi Nama Lengkap (min. 3 huruf), Tempat Lahir, Alamat Lengkap, dan Nomor WhatsApp aktif (9-16 digit).'
        );
        return;
      }
      setFormStep(2);
    } else if (formStep === 2) {
      if (
        admissionForm.guardian_name.trim().length < 3 ||
        !/^[0-9+\-\s]{9,16}$/.test(admissionForm.guardian_whatsapp.trim())
      ) {
        setFormError(
          'Mohon lengkapi Nama Lengkap Wali dan Nomor WhatsApp Wali yang valid.'
        );
        return;
      }
      setFormStep(3);
    }
  };

  const handleFinalAdmissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);
    try {
      const created = await onSubmitAdmission(admissionForm);
      setSubmittedAdmission(created);
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal mengirim pendaftaran.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRoleQuickSelect = (role: RoleCode, defaultUsername: string) => {
    setLoginRole(role);
    setLoginUsername(defaultUsername);
    setAuthError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      await onLogin({
        usernameOrEmail: loginUsername,
        password: loginPassword,
        roleCode: loginRole,
      });
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk sistem.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      await onClaimAdminPassword(claimPassword);
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'Gagal menyimpan kata sandi.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6EF] text-[#26332E]">
      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur border-b border-[#26332E]/10 px-6 py-4 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="text-lg font-bold tracking-tight text-[#064E3B] whitespace-nowrap shrink-0 text-left cursor-pointer"
        >
          {settings.institution_name}
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#26332E]"
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`hover:text-[#087A55] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'home'
                ? 'text-[#087A55] underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Beranda
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profil')}
            className={`hover:text-[#087A55] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'profil'
                ? 'text-[#087A55] underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Profil
          </button>
          <button
            type="button"
            onClick={() => onNavigate('program')}
            className={`hover:text-[#087A55] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'program'
                ? 'text-[#087A55] underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Program
          </button>
          <button
            type="button"
            onClick={() => onNavigate('madinah')}
            className={`hover:text-[#087A55] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'madinah'
                ? 'text-[#087A55] underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Program Madinah
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pendaftaran')}
            className={`hover:text-[#087A55] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'pendaftaran'
                ? 'text-[#087A55] underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Pendaftaran
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dashboard Sistem
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Masuk Sistem
            </button>
          )}
        </div>
      </header>

      {/* Secondary Sub-navigation Strip for Mobile & Full Public Pages */}
      <div className="bg-[#064E3B] text-[#F8F6EF] px-6 py-2.5 border-b border-[#C6A45B]/20 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-6 text-xs">
          <div className="flex items-center gap-5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className={`hover:text-[#C6A45B] transition-colors cursor-pointer ${
                activePage === 'home' ? 'text-[#C6A45B] font-semibold' : 'text-[#F8F6EF]/80'
              }`}
            >
              Ikhtisar Lembaga
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profil')}
              className={`hover:text-[#C6A45B] transition-colors cursor-pointer ${
                activePage === 'profil' ? 'text-[#C6A45B] font-semibold' : 'text-[#F8F6EF]/80'
              }`}
            >
              Visi & Struktur
            </button>
            <button
              type="button"
              onClick={() => onNavigate('program')}
              className={`hover:text-[#C6A45B] transition-colors cursor-pointer ${
                activePage === 'program' ? 'text-[#C6A45B] font-semibold' : 'text-[#F8F6EF]/80'
              }`}
            >
              Kurikulum Program
            </button>
            <button
              type="button"
              onClick={() => onNavigate('madinah')}
              className={`hover:text-[#C6A45B] transition-colors cursor-pointer ${
                activePage === 'madinah' ? 'text-[#C6A45B] font-semibold' : 'text-[#F8F6EF]/80'
              }`}
            >
              Alur 5 Juz Madinah
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pengajar')}
              className={`hover:text-[#C6A45B] transition-colors cursor-pointer ${
                activePage === 'pengajar' ? 'text-[#C6A45B] font-semibold' : 'text-[#F8F6EF]/80'
              }`}
            >
              Dewan Asatidz
            </button>
            <button
              type="button"
              onClick={() => onNavigate('galeri')}
              className={`hover:text-[#C6A45B] transition-colors cursor-pointer ${
                activePage === 'galeri' ? 'text-[#C6A45B] font-semibold' : 'text-[#F8F6EF]/80'
              }`}
            >
              Galeri
            </button>
            <button
              type="button"
              onClick={() => onNavigate('artikel')}
              className={`hover:text-[#C6A45B] transition-colors cursor-pointer ${
                activePage === 'artikel' ? 'text-[#C6A45B] font-semibold' : 'text-[#F8F6EF]/80'
              }`}
            >
              Artikel
            </button>
            <button
              type="button"
              onClick={() => onNavigate('faq')}
              className={`hover:text-[#C6A45B] transition-colors cursor-pointer ${
                activePage === 'faq' ? 'text-[#C6A45B] font-semibold' : 'text-[#F8F6EF]/80'
              }`}
            >
              FAQ & Kontak
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pendaftaran')}
              className={`hover:text-[#C6A45B] transition-colors cursor-pointer ${
                activePage === 'pendaftaran' ? 'text-[#C6A45B] font-semibold' : 'text-[#F8F6EF]/80'
              }`}
            >
              Formulir Pendaftaran
            </button>
          </div>
          <span className="hidden lg:inline text-[#C6A45B] whitespace-nowrap font-arabic text-sm">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </span>
        </div>
      </div>

      {/* MAIN CONTENT VIEWPORT */}
      <main className="flex-1">
        {/* ================================================================ */}
        {/* 1. HOMEPAGE                                                      */}
        {/* ================================================================ */}
        {activePage === 'home' && (
          <div>
            {/* HERO SECTION */}
            <section className="max-w-7xl mx-auto px-6 pt-10 pb-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
                  <div className="text-xs font-medium text-[#087A55] tracking-wide">
                    <span>Lembaga Pendidikan & Tahfidz Al-Qur’an Terpadu</span>
                    <span className="mx-2" aria-hidden="true">
                      ·
                    </span>
                    <span>{settings.legal_permit_number}</span>
                  </div>

                  <h1
                    className="text-3xl sm:text-5xl font-bold text-[#064E3B] leading-tight tracking-tight"
                    style={{ textWrap: 'balance' }}
                  >
                    {settings.hero_headline}
                  </h1>

                  <p className="text-base sm:text-lg text-[#26332E]/85 leading-relaxed max-w-2xl">
                    {settings.hero_subheadline}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('pendaftaran')}
                      className="px-6 py-3 text-sm font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Daftar Sekarang</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('program')}
                      className="px-5 py-3 text-sm font-semibold text-[#064E3B] bg-white border border-[#26332E]/15 rounded-lg hover:border-[#087A55] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Kenali Program Kami
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('faq')}
                      className="px-5 py-3 text-sm font-medium text-[#26332E] hover:text-[#087A55] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4 text-[#087A55]" />
                      <span>Konsultasi WhatsApp</span>
                    </button>
                  </div>

                  <div className="pt-2 border-t border-[#26332E]/10 text-xs text-[#87918A] flex flex-wrap items-center gap-2">
                    <span>Metode Talaqqi Musyafahah</span>
                    <span aria-hidden="true">·</span>
                    <span>Evaluasi Internal 5 Juz Terukur</span>
                    <span aria-hidden="true">·</span>
                    <span>Portal Pantauan Santri & Wali</span>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="relative h-full min-h-[320px] rounded-2xl overflow-hidden bg-[#064E3B] border border-[#C6A45B]/30">
                    <img
                      src={HERO_IMAGE}
                      alt="Suasana pembelajaran dan Mushaf Al-Qur'an di TPQ Tahfidz Al Bayan"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6 text-white">
                      <p className="font-arabic text-xl text-[#C6A45B] mb-1">
                        خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ
                      </p>
                      <p className="text-xs text-white/90">
                        “Sebaik-baik kalian adalah orang yang mempelajari Al-Qur’an dan mengajarkannya.” (HR. Bukhari)
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* DYNAMIC VERIFIED STATISTICS STRIP (FULL WIDTH BELOW HERO SPLIT) */}
              <div className="mt-10 bg-white rounded-xl border border-[#26332E]/10 p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#26332E]/10">
                  <div>
                    <h2 className="text-sm font-semibold text-[#064E3B]">
                      Data Statistik Terverifikasi Database Lembaga
                    </h2>
                    <p className="text-xs text-[#87918A]">
                      Angka dihitung secara langsung dari database aktif yang diverifikasi oleh Admin Akademik.
                    </p>
                  </div>
                  <span className="text-xs text-[#87918A]">
                    Tahun Akademik 2026/2027 · Diperbarui Real-Time
                  </span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div>
                    <div className="text-2xl sm:text-3xl font-bold text-[#064E3B] font-mono-tabular">
                      {statistics.verifiedStudentsCount}
                    </div>
                    <div className="text-xs font-medium text-[#26332E] mt-1">
                      Santri Aktif Terdaftar
                    </div>
                    <div className="text-xs text-[#87918A] mt-0.5">
                      Database NIS Terverifikasi
                    </div>
                  </div>

                  <div>
                    <div className="text-2xl sm:text-3xl font-bold text-[#064E3B] font-mono-tabular">
                      {statistics.verifiedTeachersCount}
                    </div>
                    <div className="text-xs font-medium text-[#26332E] mt-1">
                      Pengajar & Musyrif Bersanad
                    </div>
                    <div className="text-xs text-[#87918A] mt-0.5">
                      Hafidz/Hafidzah 30 Juz
                    </div>
                  </div>

                  <div>
                    <div className="text-2xl sm:text-3xl font-bold text-[#087A55] font-mono-tabular">
                      {statistics.activeProgramsCount}
                    </div>
                    <div className="text-xs font-medium text-[#26332E] mt-1">
                      Program Pembelajaran Inti
                    </div>
                    <div className="text-xs text-[#87918A] mt-0.5">
                      Tahsin, Tahfidz, Murajaah & 5 Juz
                    </div>
                  </div>

                  <div>
                    <div className="text-2xl sm:text-3xl font-bold text-[#C6A45B] font-mono-tabular">
                      {statistics.madinahCandidatesCount}
                    </div>
                    <div className="text-xs font-medium text-[#26332E] mt-1">
                      Kandidat Pembinaan 5 Juz Madinah
                    </div>
                    <div className="text-xs text-[#87918A] mt-0.5">
                      {statistics.passedInternal5JuzCount} Lulus Evaluasi Internal 5 Juz
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION TENTANG KAMI & METODE PEMBELAJARAN */}
            <section className="max-w-7xl mx-auto px-6 py-12 border-t border-[#26332E]/10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className="lg:col-span-5 space-y-4">
                  <div className="text-xs font-semibold text-[#087A55]">
                    01. Tentang Lembaga & Metodologi
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#064E3B] tracking-tight">
                    Pendidikan Al-Qur’an Berstandar Mutqin, Jujur, dan Terukur
                  </h2>
                  <p className="text-sm text-[#26332E]/80 leading-relaxed">
                    {settings.history_summary}
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('profil')}
                      className="text-xs font-semibold text-[#087A55] hover:text-[#064E3B] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Pelajari Sejarah, Visi & Struktur Organisasi</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white p-5 rounded-xl border border-[#26332E]/10">
                    <div className="text-xs font-semibold text-[#087A55] mb-1">
                      01 · Bimbingan Talaqqi Pengajar
                    </div>
                    <h3 className="text-base font-bold text-[#064E3B] mb-1.5">
                      Perbaikan Makhraj & Tajwid Individual
                    </h3>
                    <p className="text-xs text-[#26332E]/80 leading-relaxed">
                      Setiap santri disimak bacaannya secara langsung (musyafahah) oleh musyrif untuk memastikan ketepatan huruf sebelum menghafal.
                    </p>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-[#26332E]/10">
                    <div className="text-xs font-semibold text-[#087A55] mb-1">
                      02 · Setoran Ziyadah Berkala
                    </div>
                    <h3 className="text-base font-bold text-[#064E3B] mb-1.5">
                      Pencatatan Digital Ayat demi Ayat
                    </h3>
                    <p className="text-xs text-[#26332E]/80 leading-relaxed">
                      Setiap setoran mencatat surah, rentang ayat, nilai kelancaran, tajwid, makhraj, serta catatan evaluasi pengajar.
                    </p>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-[#26332E]/10">
                    <div className="text-xs font-semibold text-[#087A55] mb-1">
                      03 · Murajaah Terstruktur
                    </div>
                    <h3 className="text-base font-bold text-[#064E3B] mb-1.5">
                      Pemeliharaan Hafalan Sabqi & Manzil
                    </h3>
                    <p className="text-xs text-[#26332E]/80 leading-relaxed">
                      Menjaga hafalan yang telah disetor agar tidak hilang melalui jadwal rotasi murajaah harian dan pekanan yang dipantau wali.
                    </p>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-[#26332E]/10">
                    <div className="text-xs font-semibold text-[#087A55] mb-1">
                      04 · Evaluasi Kesiapan 5 Juz
                    </div>
                    <h3 className="text-base font-bold text-[#064E3B] mb-1.5">
                      Pemisahan Setoran & Kelulusan Ujian
                    </h3>
                    <p className="text-xs text-[#26332E]/80 leading-relaxed">
                      Sistem membedakan jelas antara Juz yang baru pernah disetorkan dengan Juz yang telah lulus evaluasi internal sekali duduk.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION PROGRAM UNGGULAN (5 PROGRAMS) */}
            <section className="max-w-7xl mx-auto px-6 py-12 border-t border-[#26332E]/10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <div className="text-xs font-semibold text-[#087A55] mb-1">
                    02. Kurikulum & Program Unggulan
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#064E3B] tracking-tight">
                    Lima Pilar Pembinaan Al-Qur’an
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('program')}
                  className="text-xs font-semibold text-[#087A55] hover:text-[#064E3B] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span>Lihat Silabus Lengkap Semua Program</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {programs.map((prog, index) => (
                  <div
                    key={prog.id}
                    className={`bg-white rounded-xl border border-[#26332E]/10 p-6 flex flex-col justify-between ${
                      index === 4 ? 'md:col-span-2 lg:col-span-1 border-[#C6A45B]/50' : ''
                    }`}
                  >
                    <div>
                      <div className="text-xs text-[#87918A] mb-2 flex items-center gap-1.5">
                        <span className="font-semibold text-[#087A55]">
                          0{index + 1}. {prog.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Target {prog.target_juz} Juz</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {formatRupiah(prog.tuition_fee)}/bln
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#064E3B] mb-2">
                        {prog.name}
                      </h3>
                      <p className="text-xs text-[#26332E]/80 leading-relaxed mb-4">
                        {prog.short_description}
                      </p>
                      <div className="text-xs text-[#87918A] space-y-1 border-t border-[#26332E]/10 pt-3 mb-5">
                        <div>Jadwal: {prog.schedule_summary}</div>
                        <div>Durasi: {prog.duration}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProgramId(prog.id);
                          onNavigate('program');
                        }}
                        className="px-3.5 py-2 text-xs font-semibold text-[#064E3B] bg-[#F8F6EF] rounded-lg hover:bg-[#087A55] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Detail Program
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenRegistrationForProgram(prog.id)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Daftar Program
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION KHUSUS PROGRAM 5 JUZ MADINAH */}
            <section className="max-w-7xl mx-auto px-6 py-12">
              <div className="rounded-2xl overflow-hidden bg-[#064E3B] text-white border border-[#C6A45B]/40">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <div className="text-xs text-[#C6A45B] font-medium">
                        <span>Program Unggulan TPQ Tahfidz Al Bayan</span>
                        <span className="mx-2" aria-hidden="true">
                          ·
                        </span>
                        <span>Target Hafalan 5 Juz Mutqin</span>
                      </div>

                      <h2
                        className="text-2xl sm:text-4xl font-bold text-white leading-tight"
                        style={{ textWrap: 'balance' }}
                      >
                        Langkah Menuju Madinah, Bersama Perjalanan Menjaga Al-Qur&apos;an.
                      </h2>

                      <p className="text-sm text-white/85 leading-relaxed">
                        Program pembinaan terpadu yang mempersiapkan santri mencapai kemutqinan hafalan 5 Juz melalui tahapan tahsin, ziyadah, murajaah, dan evaluasi kesiapan internal sebelum difasilitasi mengikuti setoran hafalan di Madinah Al-Munawwarah bersama mitra penyelenggara resmi.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                        <div className="bg-white/5 border border-white/10 rounded-lg p-3.5">
                          <div className="text-xs text-[#C6A45B] font-semibold">
                            Tahap 1–5
                          </div>
                          <div className="text-sm font-bold text-white mt-0.5">
                            Pembinaan & Setoran 5 Juz
                          </div>
                          <p className="text-xs text-white/75 mt-1">
                            Tahsin, ziyadah, dan murajaah intensif bersama musyrif.
                          </p>
                        </div>

                        <div className="bg-white/5 border border-white/10 rounded-lg p-3.5">
                          <div className="text-xs text-[#C6A45B] font-semibold">
                            Tahap 6
                          </div>
                          <div className="text-sm font-bold text-white mt-0.5">
                            Evaluasi Kesiapan Internal
                          </div>
                          <p className="text-xs text-white/75 mt-1">
                            Ujian tasmi’ 5 Juz internal sebagai syarat pemberkasan.
                          </p>
                        </div>

                        <div className="bg-white/5 border border-white/10 rounded-lg p-3.5">
                          <div className="text-xs text-[#C6A45B] font-semibold">
                            Tahap 7–9
                          </div>
                          <div className="text-sm font-bold text-white mt-0.5">
                            Ujian & Sertifikasi Madinah
                          </div>
                          <p className="text-xs text-white/75 mt-1">
                            Setoran langsung di Madinah & verifikasi sertifikat resmi.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 pt-2">
                      <p className="text-xs text-white/75 leading-relaxed border-t border-white/15 pt-4">
                        Catatan Transparansi Akademik: {settings.madinah_program_disclaimer}
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onNavigate('madinah')}
                          className="px-5 py-2.5 text-xs font-semibold text-[#064E3B] bg-[#C6A45B] rounded-lg hover:bg-[#d4b46b] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Pelajari 9 Tahapan Program Madinah
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenRegistrationForProgram('prog-madinah-5juz')
                          }
                          className="px-5 py-2.5 text-xs font-semibold text-white border border-white/30 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Daftar Asesmen Program Madinah
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 relative min-h-[280px]">
                    <img
                      src={MADINAH_IMAGE}
                      alt="Pelataran Masjid Nabawi Madinah Al-Munawwarah"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#064E3B] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#064E3B] lg:via-transparent lg:to-transparent" />
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION PENGAJAR & TESTIMONI (CLAIM-TO-PROOF ADJACENCY) */}
            <section className="max-w-7xl mx-auto px-6 py-12 border-t border-[#26332E]/10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* Pengajar Terverifikasi */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-xs font-semibold text-[#087A55] mb-1">
                        03. Dewan Asatidz & Musyrif
                      </div>
                      <h2 className="text-2xl font-bold text-[#064E3B]">
                        Dibimbing Pengajar Bersanad & Hafidz 30 Juz
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('pengajar')}
                      className="text-xs font-semibold text-[#087A55] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Lihat Semua Pengajar
                    </button>
                  </div>

                  <div className="space-y-4">
                    {teachers.map((teacher) => (
                      <div
                        key={teacher.id}
                        className="bg-white rounded-xl border border-[#26332E]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="text-xs text-[#87918A]">
                            <span className="font-mono-tabular text-[#087A55] font-medium">
                              {teacher.nip}
                            </span>
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span>{teacher.role_title}</span>
                          </div>
                          <h3 className="text-base font-bold text-[#064E3B]">
                            {teacher.full_name}
                          </h3>
                          <p className="text-xs text-[#26332E]/80">
                            {teacher.competency}
                          </p>
                          <p className="text-xs text-[#87918A]">
                            Sanad & Sertifikasi: {teacher.sanad_certification} · Pengalaman: {teacher.teaching_experience}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Testimoni Wali Santri */}
                <div className="lg:col-span-5 space-y-6">
                  <div>
                    <div className="text-xs font-semibold text-[#087A55] mb-1">
                      04. Bukti & Testimoni Wali Santri
                    </div>
                    <h2 className="text-2xl font-bold text-[#064E3B]">
                      Perkembangan Nyata yang Terpantau
                    </h2>
                  </div>

                  <div className="space-y-4">
                    {testimonials.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white rounded-xl border border-[#26332E]/10 p-5 space-y-3"
                      >
                        <div className="text-xs font-semibold text-[#087A55]">
                          Capaian: {item.outcome_highlight}
                        </div>
                        <p className="text-xs text-[#26332E]/85 leading-relaxed italic">
                          &ldquo;{item.quote}&rdquo;
                        </p>
                        <div className="pt-2 border-t border-[#26332E]/10 text-xs text-[#87918A]">
                          <strong className="text-[#064E3B] font-semibold">
                            {item.person_name}
                          </strong>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{item.person_role}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION GALERI & ARTIKEL EDUKASI */}
            <section className="max-w-7xl mx-auto px-6 py-12 border-t border-[#26332E]/10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <div className="text-xs font-semibold text-[#087A55] mb-1">
                    05. Dokumentasi & Literasi Al-Qur’an
                  </div>
                  <h2 className="text-2xl font-bold text-[#064E3B]">
                    Galeri Kegiatan & Artikel Pembinaan
                  </h2>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold text-[#087A55]">
                  <button
                    type="button"
                    onClick={() => onNavigate('galeri')}
                    className="hover:underline cursor-pointer"
                  >
                    Semua Galeri
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('artikel')}
                    className="hover:underline cursor-pointer"
                  >
                    Semua Artikel
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {articles.map((art) => (
                  <article
                    key={art.id}
                    className="bg-white rounded-xl border border-[#26332E]/10 overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-44 bg-[#064E3B] overflow-hidden">
                        <img
                          src={art.image_url}
                          alt={art.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5">
                        <div className="text-xs text-[#87918A] mb-2">
                          <span className="text-[#087A55] font-medium">
                            {art.category}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{art.publish_date}</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{art.read_time_minutes} mnt baca</span>
                        </div>
                        <h3 className="text-base font-bold text-[#064E3B] mb-2 leading-snug">
                          {art.title}
                        </h3>
                        <p className="text-xs text-[#26332E]/80 leading-relaxed">
                          {art.excerpt}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedArticle(art);
                          onNavigate('artikel');
                        }}
                        className="text-xs font-semibold text-[#087A55] hover:text-[#064E3B] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Baca Selengkapnya</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ================================================================ */}
        {/* 2. HALAMAN PROFIL LEMBAGA                                        */}
        {/* ================================================================ */}
        {activePage === 'profil' && (
          <div className="max-w-5xl mx-auto px-6 py-12 space-y-10">
            <div className="space-y-3 border-b border-[#26332E]/10 pb-6">
              <div className="text-xs text-[#087A55] font-semibold">
                Profil Resmi Lembaga · {settings.legal_permit_number}
              </div>
              <h1 className="text-3xl font-bold text-[#064E3B]">
                Tentang {settings.institution_name}
              </h1>
              <p className="text-sm text-[#26332E]/80 leading-relaxed">
                {settings.tagline}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl border border-[#26332E]/10 space-y-3">
                <h2 className="text-lg font-bold text-[#064E3B]">
                  Sejarah Pendirian
                </h2>
                <p className="text-xs text-[#26332E]/80 leading-relaxed">
                  {settings.history_summary}
                </p>
              </div>

              <div className="bg-white p-6 rounded-xl border border-[#26332E]/10 space-y-3">
                <h2 className="text-lg font-bold text-[#064E3B]">
                  Sambutan Kepala Lembaga / Pengasuh
                </h2>
                <p className="text-xs text-[#26332E]/80 leading-relaxed italic">
                  &ldquo;{settings.director_message}&rdquo;
                </p>
                <div className="text-xs font-semibold text-[#087A55] pt-2">
                  {settings.director_name} — Direktur / Pengasuh Lembaga
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-[#26332E]/10 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#064E3B] mb-2">
                  Visi Lembaga
                </h2>
                <p className="text-sm text-[#26332E] font-medium">
                  {settings.vision}
                </p>
              </div>

              <div className="border-t border-[#26332E]/10 pt-5">
                <h2 className="text-lg font-bold text-[#064E3B] mb-3">
                  Misi Pendidikan & Tahfidz
                </h2>
                <ol className="space-y-2 text-xs text-[#26332E]/85 list-decimal list-inside">
                  {settings.missions.map((m, i) => (
                    <li key={i} className="leading-relaxed">
                      {m}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-[#26332E]/10 pt-5">
                <h2 className="text-lg font-bold text-[#064E3B] mb-3">
                  Prinsip & Nilai Pendidikan
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {settings.educational_values.map((val, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-lg bg-[#F8F6EF] text-xs font-medium text-[#064E3B]"
                    >
                      0{i + 1}. {val}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Struktur Organisasi */}
            <div className="bg-white p-6 rounded-xl border border-[#26332E]/10 space-y-4">
              <h2 className="text-lg font-bold text-[#064E3B]">
                Struktur Organisasi & Pimpinan Lembaga
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-lg bg-[#F8F6EF]">
                  <div className="text-[#87918A]">Kepala Lembaga / Direktur</div>
                  <div className="font-bold text-[#064E3B] text-sm mt-1">
                    {settings.director_name}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#F8F6EF]">
                  <div className="text-[#87918A]">Super Admin & Sistem</div>
                  <div className="font-bold text-[#064E3B] text-sm mt-1">
                    Ustadz H. Fauzan Al-Bayan, Lc., M.Ag.
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#F8F6EF]">
                  <div className="text-[#87918A]">Kepala Administrasi Akademik</div>
                  <div className="font-bold text-[#064E3B] text-sm mt-1">
                    Ustadzah Nabila Rahmah, S.Pd.I.
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#F8F6EF]">
                  <div className="text-[#87918A]">Koordinator Tahfidz & 5 Juz Madinah</div>
                  <div className="font-bold text-[#064E3B] text-sm mt-1">
                    Ustadz Salman Al-Farisi, Lc., Al-Hafidz
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#F8F6EF]">
                  <div className="text-[#87918A]">Bendahara Lembaga</div>
                  <div className="font-bold text-[#064E3B] text-sm mt-1">
                    Hj. Siti Sarah Aminah, S.E., Ak.
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#F8F6EF]">
                  <div className="text-[#87918A]">Izin Operasional Kemenag</div>
                  <div className="font-bold text-[#087A55] text-sm mt-1">
                    {settings.legal_permit_number}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 3. HALAMAN PROGRAM DETAIL                                        */}
        {/* ================================================================ */}
        {activePage === 'program' && (
          <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#26332E]/10 pb-6">
              <div>
                <div className="text-xs font-semibold text-[#087A55] mb-1">
                  Katalog Kurikulum Resmi
                </div>
                <h1 className="text-3xl font-bold text-[#064E3B]">
                  Program Pembelajaran & Tahfidz Al-Qur’an
                </h1>
              </div>

              {/* Interactive Program Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-[#26332E]/10 rounded-lg">
                {programs.map((prog) => (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() => setSelectedProgramId(prog.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedProgram.id === prog.id
                        ? 'bg-[#087A55] text-white'
                        : 'text-[#26332E] hover:bg-[#F8F6EF]'
                    }`}
                  >
                    {prog.category}
                  </button>
                ))}
              </div>
            </div>

            {selectedProgram && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 bg-white rounded-xl border border-[#26332E]/10 p-6 sm:p-8 space-y-6">
                  <div>
                    <div className="text-xs text-[#87918A] mb-2">
                      <span className="text-[#087A55] font-semibold">
                        Kategori: {selectedProgram.category}
                      </span>
                      <span className="mx-2" aria-hidden="true">
                        ·
                      </span>
                      <span>Target: {selectedProgram.target_juz} Juz</span>
                      <span className="mx-2" aria-hidden="true">
                        ·
                      </span>
                      <span>Durasi: {selectedProgram.duration}</span>
                    </div>
                    <h2 className="text-2xl font-bold text-[#064E3B]">
                      {selectedProgram.name}
                    </h2>
                    <p className="text-sm text-[#26332E]/85 leading-relaxed mt-3">
                      {selectedProgram.full_description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#26332E]/10 pt-6">
                    <div>
                      <h3 className="text-sm font-bold text-[#064E3B] mb-2">
                        Tujuan Pembelajaran
                      </h3>
                      <ul className="space-y-2 text-xs text-[#26332E]/85">
                        {selectedProgram.objectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-[#087A55] shrink-0 mt-0.5" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#064E3B] mb-2">
                        Persyaratan Peserta
                      </h3>
                      <ul className="space-y-2 text-xs text-[#26332E]/85">
                        {selectedProgram.requirements.map((req, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <ShieldCheck className="w-4 h-4 text-[#087A55] shrink-0 mt-0.5" />
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="border-t border-[#26332E]/10 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-lg bg-[#F8F6EF]">
                      <div className="text-[#87918A] mb-1">Sasaran Peserta</div>
                      <div className="font-semibold text-[#064E3B]">
                        {selectedProgram.target_audience}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-[#F8F6EF]">
                      <div className="text-[#87918A] mb-1">Metode Pembelajaran</div>
                      <div className="font-semibold text-[#064E3B]">
                        {selectedProgram.methodology}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white rounded-xl border border-[#26332E]/10 p-6 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-[#064E3B]">
                      Rincian Jadwal & Biaya Pendidikan
                    </h3>
                    <div className="space-y-3 text-xs border-t border-[#26332E]/10 pt-4">
                      <div className="flex justify-between">
                        <span className="text-[#87918A]">SPP Bulanan</span>
                        <span className="font-bold text-[#064E3B] font-mono-tabular">
                          {formatRupiah(selectedProgram.tuition_fee)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#87918A]">Biaya Pendaftaran & Asesmen</span>
                        <span className="font-bold text-[#064E3B] font-mono-tabular">
                          {formatRupiah(selectedProgram.registration_fee)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#87918A]">Jadwal Halaqah</span>
                        <span className="font-medium text-[#26332E] text-right">
                          {selectedProgram.schedule_summary}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#87918A]">Target Capaian</span>
                        <span className="font-semibold text-[#087A55]">
                          {selectedProgram.target_juz} Juz Mutqin
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-[#26332E]/10">
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenRegistrationForProgram(selectedProgram.id)
                      }
                      className="w-full py-3 px-4 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors cursor-pointer"
                    >
                      Daftar {selectedProgram.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('madinah')}
                      className="w-full py-2.5 px-4 text-xs font-medium text-[#064E3B] bg-[#F8F6EF] rounded-lg hover:bg-[#26332E]/10 transition-colors cursor-pointer"
                    >
                      Lihat Alur Setoran 5 Juz Madinah
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* 4. HALAMAN PROGRAM 5 JUZ MADINAH                                 */}
        {/* ================================================================ */}
        {activePage === 'madinah' && (
          <div className="max-w-7xl mx-auto px-6 py-12 space-y-10">
            <div className="rounded-2xl overflow-hidden bg-[#064E3B] text-white border border-[#C6A45B]/40 p-8 sm:p-10">
              <div className="max-w-3xl space-y-4">
                <div className="text-xs text-[#C6A45B] font-semibold">
                  Program Unggulan Sertifikasi · Mitra: {settings.madinah_organizer_partner}
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
                  Langkah Menuju Madinah, Bersama Perjalanan Menjaga Al-Qur&apos;an.
                </h1>
                <p className="text-sm text-white/85 leading-relaxed">
                  Alur pembinaan terstruktur dari registrasi awal, pemantapan 5 Juz mutqin, kelulusan evaluasi kesiapan internal di TPQ Tahfidz Al Bayan, hingga pelaksanaan setoran hafalan di Madinah Al-Munawwarah.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenRegistrationForProgram('prog-madinah-5juz')
                    }
                    className="px-6 py-3 text-xs font-semibold text-[#064E3B] bg-[#C6A45B] rounded-lg hover:bg-[#d4b46b] transition-colors cursor-pointer"
                  >
                    Daftar Pembinaan 5 Juz Madinah Sekarang
                  </button>
                </div>
              </div>
            </div>

            {/* 9 TAHAPAN PERJALANAN PESERTA */}
            <div className="space-y-6">
              <div>
                <div className="text-xs font-semibold text-[#087A55] mb-1">
                  Alur Resmi 9 Tahap
                </div>
                <h2 className="text-2xl font-bold text-[#064E3B]">
                  Peta Perjalanan Peserta Program 5 Juz Madinah
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {MADINAH_9_JOURNEY_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="bg-white rounded-xl border border-[#26332E]/10 p-5 space-y-2"
                  >
                    <div className="text-xs font-bold text-[#087A55] font-mono-tabular">
                      Tahap {item.step}
                    </div>
                    <h3 className="text-base font-bold text-[#064E3B]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#26332E]/80 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* PERBEDAAN TEGAS EVALUASI INTERNAL VS SERTIFIKASI RESMI MADINAH */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-3">
                <div className="text-xs font-semibold text-[#087A55]">
                  Kewenangan Internal TPQ Tahfidz Al Bayan
                </div>
                <h3 className="text-lg font-bold text-[#064E3B]">
                  1. Kelulusan Evaluasi Kesiapan Internal (5 Juz)
                </h3>
                <p className="text-xs text-[#26332E]/80 leading-relaxed">
                  Merupakan ujian tasmi’ 5 Juz sekali duduk di hadapan Dewan Penguji Internal TPQ Tahfidz Al Bayan untuk memastikan hafalan santri telah mencapai derajat mutqin (minimal predikat Jayyid Jiddan). Kelulusan evaluasi internal adalah syarat wajib sebelum pemberkasan keberangkatan, namun bukan merupakan sertifikat resmi dari pihak Madinah.
                </p>
              </div>

              <div className="bg-white rounded-xl border border-[#C6A45B]/60 p-6 space-y-3">
                <div className="text-xs font-semibold text-[#C6A45B]">
                  Kewenangan Penyelenggara & Penguji Resmi di Madinah
                </div>
                <h3 className="text-lg font-bold text-[#064E3B]">
                  2. Kelulusan Ujian & Sertifikasi Resmi Madinah
                </h3>
                <p className="text-xs text-[#26332E]/80 leading-relaxed">
                  Dilaksanakan secara langsung di Madinah Al-Munawwarah oleh masyayikh/penguji dari pihak penyelenggara resmi ({settings.madinah_organizer_partner}). Sertifikat hanya dinyatakan resmi dan terverifikasi di dalam sistem setelah peserta mengikuti ujian di Madinah dan sertifikatnya diterbitkan oleh pihak berwenang.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 5. HALAMAN PENGAJAR / GALERI / ARTIKEL / FAQ                     */}
        {/* ================================================================ */}
        {activePage === 'pengajar' && (
          <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
            <div>
              <div className="text-xs font-semibold text-[#087A55] mb-1">
                Profil Pendidik Terverifikasi
              </div>
              <h1 className="text-3xl font-bold text-[#064E3B]">
                Dewan Asatidz & Musyrif Tahfidz
              </h1>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {teachers.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-3"
                >
                  <div className="text-xs text-[#87918A]">
                    <span className="font-mono-tabular text-[#087A55] font-semibold">
                      {t.nip}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{t.teaching_experience}</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#064E3B]">
                    {t.full_name}
                  </h2>
                  <div className="text-xs font-medium text-[#087A55]">
                    {t.role_title}
                  </div>
                  <p className="text-xs text-[#26332E]/80 leading-relaxed">
                    {t.bio}
                  </p>
                  <div className="pt-3 border-t border-[#26332E]/10 text-xs text-[#87918A] space-y-1">
                    <div>Kompetensi: {t.competency}</div>
                    <div>Sanad: {t.sanad_certification}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePage === 'galeri' && (
          <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
            <div>
              <div className="text-xs font-semibold text-[#087A55] mb-1">
                Dokumentasi Resmi Lembaga
              </div>
              <h1 className="text-3xl font-bold text-[#064E3B]">
                Galeri Pembelajaran, Tasmi&apos; & Rihlah Madinah
              </h1>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {galleries.map((g) => (
                <div
                  key={g.id}
                  className="bg-white rounded-xl border border-[#26332E]/10 overflow-hidden"
                >
                  <div className="h-64 bg-[#064E3B]">
                    <img
                      src={g.image_url}
                      alt={g.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <div className="text-xs text-[#87918A] mb-1">
                      <span className="text-[#087A55] font-semibold">
                        {g.category}
                      </span>
                      <span className="mx-1.5">·</span>
                      <span>{g.event_date}</span>
                    </div>
                    <h2 className="text-base font-bold text-[#064E3B] mb-1">
                      {g.title}
                    </h2>
                    <p className="text-xs text-[#26332E]/80">{g.caption}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activePage === 'artikel' && (
          <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
            <div>
              <div className="text-xs font-semibold text-[#087A55] mb-1">
                Pusat Edukasi Tahsin, Tahfidz & Murajaah
              </div>
              <h1 className="text-3xl font-bold text-[#064E3B]">
                Artikel & Khazanah Al-Qur&apos;an
              </h1>
            </div>

            {selectedArticle && (
              <div className="bg-white rounded-xl border border-[#087A55]/30 p-6 sm:p-8 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs text-[#87918A]">
                    <span className="text-[#087A55] font-semibold">
                      {selectedArticle.category}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>Oleh {selectedArticle.author_name}</span>
                    <span className="mx-1.5">·</span>
                    <span>{selectedArticle.publish_date}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(null)}
                    className="text-xs font-semibold text-[#087A55] hover:underline cursor-pointer"
                  >
                    Tutup Artikel
                  </button>
                </div>
                <h2 className="text-2xl font-bold text-[#064E3B]">
                  {selectedArticle.title}
                </h2>
                <p className="text-sm text-[#26332E]/85 leading-relaxed">
                  {selectedArticle.content}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {articles.map((art) => (
                <div
                  key={art.id}
                  className="bg-white rounded-xl border border-[#26332E]/10 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="h-44 bg-[#064E3B]">
                      <img
                        src={art.image_url}
                        alt={art.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5">
                      <div className="text-xs text-[#87918A] mb-2">
                        <span className="text-[#087A55] font-semibold">
                          {art.category}
                        </span>
                        <span className="mx-1.5">·</span>
                        <span>{art.publish_date}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#064E3B] mb-2">
                        {art.title}
                      </h3>
                      <p className="text-xs text-[#26332E]/80">{art.excerpt}</p>
                    </div>
                  </div>
                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={() => setSelectedArticle(art)}
                      className="text-xs font-semibold text-[#087A55] hover:underline cursor-pointer"
                    >
                      Baca Artikel Ini
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(activePage === 'faq' || activePage === 'kontak') && (
          <div className="max-w-5xl mx-auto px-6 py-12 space-y-10">
            <div>
              <div className="text-xs font-semibold text-[#087A55] mb-1">
                Pusat Bantuan & Sekretariat Pendaftaran
              </div>
              <h1 className="text-3xl font-bold text-[#064E3B]">
                Pertanyaan Umum (FAQ) & Kontak Resmi
              </h1>
            </div>

            <div className="space-y-4">
              {settings.faq_items.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-xl border border-[#26332E]/10 p-5 space-y-2"
                >
                  <div className="text-xs text-[#087A55] font-semibold">
                    {item.category}
                  </div>
                  <h2 className="text-base font-bold text-[#064E3B]">
                    {item.question}
                  </h2>
                  <p className="text-xs text-[#26332E]/80 leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
              <div>
                <div className="text-[#87918A] mb-1">Alamat Kampus & Sekretariat</div>
                <div className="font-semibold text-[#064E3B]">
                  {settings.address}
                </div>
              </div>
              <div>
                <div className="text-[#87918A] mb-1">Layanan WhatsApp & Telepon</div>
                <div className="font-semibold text-[#064E3B] font-mono-tabular">
                  +{settings.whatsapp_number}
                </div>
              </div>
              <div>
                <div className="text-[#87918A] mb-1">Surat Elektronik Resmi</div>
                <div className="font-semibold text-[#064E3B]">
                  {settings.email}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 6. HALAMAN PENDAFTARAN SANTRI BARU (3 TAHAP + KONFIRMASI)        */}
        {/* ================================================================ */}
        {activePage === 'pendaftaran' && (
          <div className="max-w-3xl mx-auto px-6 py-12">
            {submittedAdmission ? (
              <div className="bg-white rounded-xl border border-[#087A55]/40 p-8 space-y-6">
                <div className="flex items-center gap-3 text-[#087A55]">
                  <CheckCircle2 className="w-8 h-8 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold">
                      Pendaftaran Online Berhasil Disimpan ke Database
                    </div>
                    <h1 className="text-2xl font-bold text-[#064E3B]">
                      Bukti Registrasi Calon Santri
                    </h1>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-[#F8F6EF] border border-[#26332E]/10 space-y-3 text-xs">
                  <div className="flex justify-between items-center border-b border-[#26332E]/10 pb-3">
                    <span className="text-[#87918A]">Nomor Registrasi Resmi</span>
                    <span className="text-base font-bold text-[#064E3B] font-mono-tabular">
                      {submittedAdmission.registration_number}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#87918A]">Nama Calon Santri</span>
                    <span className="font-semibold text-[#26332E]">
                      {submittedAdmission.full_name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#87918A]">Nama Orang Tua / Wali</span>
                    <span className="font-semibold text-[#26332E]">
                      {submittedAdmission.guardian_name} (
                      {submittedAdmission.guardian_whatsapp})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#87918A]">Program Pilihan</span>
                    <span className="font-semibold text-[#087A55]">
                      {programs.find((p) => p.id === submittedAdmission.program_id)
                        ?.name || submittedAdmission.program_id}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#87918A]">Status Saat Ini</span>
                    <span className="font-semibold text-[#064E3B]">
                      {submittedAdmission.admission_status}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#26332E]/80 leading-relaxed">
                  Data pendaftaran Anda telah tersimpan di sistem Penerimaan Santri Baru TPQ Tahfidz Al Bayan. Tim Admin Akademik akan melakukan verifikasi berkas dan menjadwalkan sesi asesmen bacaan serta hafalan awal.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href={`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(
                      `Assalamu'alaikum Admin TPQ Tahfidz Al Bayan, saya telah mendaftarkan calon santri a.n. ${submittedAdmission.full_name} dengan Nomor Registrasi ${submittedAdmission.registration_number}. Mohon informasi jadwal asesmen.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors inline-flex items-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Konfirmasi via WhatsApp Admin</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2.5 text-xs font-semibold text-[#064E3B] bg-[#F8F6EF] border border-[#26332E]/15 rounded-lg hover:border-[#087A55] transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Cetak Bukti Registrasi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedAdmission(null);
                      setFormStep(1);
                    }}
                    className="px-4 py-2.5 text-xs font-medium text-[#87918A] hover:text-[#26332E] cursor-pointer"
                  >
                    Daftarkan Santri Lain
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-[#26332E]/10 p-6 sm:p-8 space-y-6">
                <div className="border-b border-[#26332E]/10 pb-5">
                  <div className="text-xs font-semibold text-[#087A55] mb-1">
                    Penerimaan Santri Baru Tahun Akademik 2026/2027
                  </div>
                  <h1 className="text-2xl font-bold text-[#064E3B]">
                    Formulir Pendaftaran Online Terintegrasi
                  </h1>
                  <div className="flex items-center gap-3 mt-4 text-xs">
                    <button
                      type="button"
                      onClick={() => setFormStep(1)}
                      className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                        formStep === 1
                          ? 'bg-[#087A55] text-white'
                          : 'bg-[#F8F6EF] text-[#26332E]'
                      }`}
                    >
                      1. Identitas Calon Santri
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (formStep > 1) setFormStep(2);
                      }}
                      className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                        formStep === 2
                          ? 'bg-[#087A55] text-white'
                          : 'bg-[#F8F6EF] text-[#26332E]'
                      }`}
                    >
                      2. Data Orang Tua / Wali
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (formStep > 2) setFormStep(3);
                      }}
                      className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
                        formStep === 3
                          ? 'bg-[#087A55] text-white'
                          : 'bg-[#F8F6EF] text-[#26332E]'
                      }`}
                    >
                      3. Riwayat Al-Qur&apos;an & Program
                    </button>
                  </div>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
                  >
                    {formError}
                  </div>
                )}

                <form onSubmit={handleFinalAdmissionSubmit} className="space-y-5">
                  {formStep === 1 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="adm-fullname"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Nama Lengkap Calon Santri *
                        </label>
                        <input
                          id="adm-fullname"
                          type="text"
                          required
                          value={admissionForm.full_name}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              full_name: e.target.value,
                            })
                          }
                          placeholder="Contoh: Muhammad Zidan Al-Farisi"
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="adm-nik"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          NIK (Opsional)
                        </label>
                        <input
                          id="adm-nik"
                          type="text"
                          value={admissionForm.nik}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              nik: e.target.value,
                            })
                          }
                          placeholder="16 digit NIK"
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="adm-gender"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Jenis Kelamin *
                        </label>
                        <select
                          id="adm-gender"
                          value={admissionForm.gender}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              gender: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55] bg-white"
                        >
                          <option value="Laki-laki">Laki-laki</option>
                          <option value="Perempuan">Perempuan</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="adm-birthplace"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Tempat Lahir *
                        </label>
                        <input
                          id="adm-birthplace"
                          type="text"
                          required
                          value={admissionForm.birth_place}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              birth_place: e.target.value,
                            })
                          }
                          placeholder="Contoh: Bandung"
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="adm-birthdate"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Tanggal Lahir *
                        </label>
                        <input
                          id="adm-birthdate"
                          type="date"
                          required
                          value={admissionForm.birth_date}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              birth_date: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="adm-phone"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Nomor WhatsApp Aktif *
                        </label>
                        <input
                          id="adm-phone"
                          type="tel"
                          required
                          value={admissionForm.phone_whatsapp}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              phone_whatsapp: e.target.value,
                            })
                          }
                          placeholder="081234567890"
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="adm-email"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Alamat Email
                        </label>
                        <input
                          id="adm-email"
                          type="email"
                          value={admissionForm.email}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              email: e.target.value,
                            })
                          }
                          placeholder="email@domain.com"
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="adm-address"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Alamat Domisili Lengkap *
                        </label>
                        <textarea
                          id="adm-address"
                          rows={2}
                          required
                          value={admissionForm.address}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              address: e.target.value,
                            })
                          }
                          placeholder="Nama jalan, nomor rumah, kelurahan, kecamatan, kota"
                          className="w-full px-3.5 py-2 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>
                    </div>
                  )}

                  {formStep === 2 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="adm-guardian-name"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Nama Lengkap Orang Tua / Wali *
                        </label>
                        <input
                          id="adm-guardian-name"
                          type="text"
                          required
                          value={admissionForm.guardian_name}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              guardian_name: e.target.value,
                            })
                          }
                          placeholder="Contoh: H. Ahmad Ridwan"
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="adm-guardian-rel"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Hubungan Keluarga *
                        </label>
                        <select
                          id="adm-guardian-rel"
                          value={admissionForm.guardian_relation}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              guardian_relation: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55] bg-white"
                        >
                          <option value="Ayah Kandung">Ayah Kandung</option>
                          <option value="Ibu Kandung">Ibu Kandung</option>
                          <option value="Wali Keluarga">Wali Keluarga</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="adm-guardian-wa"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Nomor WhatsApp Wali *
                        </label>
                        <input
                          id="adm-guardian-wa"
                          type="tel"
                          required
                          value={admissionForm.guardian_whatsapp}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              guardian_whatsapp: e.target.value,
                            })
                          }
                          placeholder="081298765432"
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="adm-guardian-addr"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Alamat Wali (Kosongkan jika sama dengan santri)
                        </label>
                        <input
                          id="adm-guardian-addr"
                          type="text"
                          value={admissionForm.guardian_address}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              guardian_address: e.target.value,
                            })
                          }
                          placeholder="Alamat tempat tinggal wali"
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>
                    </div>
                  )}

                  {formStep === 3 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="adm-program"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Pilihan Program Pembelajaran *
                        </label>
                        <select
                          id="adm-program"
                          value={admissionForm.program_id}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              program_id: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55] bg-white"
                        >
                          {programs.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} — Target {p.target_juz} Juz (
                              {formatRupiah(p.tuition_fee)}/bln)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="adm-reading-level"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Kemampuan Membaca Al-Qur&apos;an Saat Ini *
                        </label>
                        <select
                          id="adm-reading-level"
                          value={admissionForm.quran_reading_level}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              quran_reading_level: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55] bg-white"
                        >
                          <option value="Pemula / Iqra">Pemula / Iqra</option>
                          <option value="Lancar Belum Bertajwid">
                            Lancar Belum Bertajwid
                          </option>
                          <option value="Lancar Bertajwid">
                            Lancar Bertajwid
                          </option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="adm-current-juz"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Jumlah Hafalan Saat Ini (Juz)
                        </label>
                        <input
                          id="adm-current-juz"
                          type="number"
                          min={0}
                          max={30}
                          value={admissionForm.current_memorization_juz}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              current_memorization_juz: Number(e.target.value),
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="adm-tahsin-hist"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Riwayat Pembelajaran Tahsin
                        </label>
                        <input
                          id="adm-tahsin-hist"
                          type="text"
                          value={admissionForm.tahsin_history}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              tahsin_history: e.target.value,
                            })
                          }
                          placeholder="Contoh: Tahsin Metode Tilawati / Talaqqi"
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="adm-target-juz"
                          className="block text-xs font-semibold text-[#064E3B] mb-1"
                        >
                          Target Hafalan yang Diinginkan (Juz)
                        </label>
                        <input
                          id="adm-target-juz"
                          type="number"
                          min={1}
                          max={30}
                          value={admissionForm.target_memorization_juz}
                          onChange={(e) =>
                            setAdmissionForm({
                              ...admissionForm,
                              target_memorization_juz: Number(e.target.value),
                            })
                          }
                          className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-[#26332E]/10">
                    {formStep > 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setFormStep((prev) => (prev === 3 ? 2 : 1))
                        }
                        className="px-4 py-2.5 text-xs font-semibold text-[#26332E] bg-[#F8F6EF] rounded-lg hover:bg-[#26332E]/10 cursor-pointer"
                      >
                        Kembali ke Tahap Sebelumnya
                      </button>
                    ) : (
                      <div />
                    )}

                    {formStep < 3 ? (
                      <button
                        type="button"
                        onClick={handleNextAdmissionStep}
                        className="px-5 py-2.5 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors cursor-pointer"
                      >
                        Lanjut ke Tahap Berikutnya
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-6 py-2.5 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {isSubmitting
                          ? 'Menyimpan Pendaftaran...'
                          : 'Kirim Formulir Pendaftaran'}
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* 7. HALAMAN LOGIN & AKSES MULTI-ROLE (7 ROLE RBAC)                */}
        {/* ================================================================ */}
        {activePage === 'login' && (
          <div className="max-w-4xl mx-auto px-6 py-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 bg-white rounded-xl border border-[#26332E]/10 p-6 sm:p-8 space-y-6">
                <div>
                  <div className="text-xs font-semibold text-[#087A55] mb-1">
                    Sistem Informasi Manajemen & Portal Akademik
                  </div>
                  <h1 className="text-2xl font-bold text-[#064E3B]">
                    Masuk ke Portal {settings.institution_name}
                  </h1>
                  <p className="text-xs text-[#87918A] mt-1">
                    Pilih peran pengguna untuk menguji hak akses (Role-Based Access Control) atau masuk menggunakan akun resmi.
                  </p>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
                  >
                    {authError}
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-username"
                      className="block text-xs font-semibold text-[#064E3B] mb-1"
                    >
                      Username atau Email Akun
                    </label>
                    <input
                      id="login-username"
                      type="text"
                      required
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-[#064E3B] mb-1"
                    >
                      Kata Sandi (Opsional pada Mode Demo Preview kecuali telah diklaim)
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Masukkan kata sandi akun"
                      className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-[#26332E]/20 focus:outline-none focus:border-[#087A55]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3 px-4 text-xs font-semibold text-white bg-[#087A55] rounded-lg hover:bg-[#064E3B] transition-colors cursor-pointer"
                  >
                    {authLoading
                      ? 'Memverifikasi Sesi...'
                      : `Masuk sebagai ${loginRole.replace('_', ' ')}`}
                  </button>
                </form>

                {/* First-Run Admin Password Setup Card (SecureCoder Baseline) */}
                {!data.authStatus.isAdminPasswordConfigured && (
                  <form
                    onSubmit={handleClaimSubmit}
                    className="p-4 rounded-xl bg-[#F8F6EF] border border-[#C6A45B]/50 space-y-3"
                  >
                    <div className="text-xs font-bold text-[#064E3B]">
                      Pengaturan Awal Kata Sandi Super Administrator (First-Run Claim)
                    </div>
                    <p className="text-xs text-[#26332E]/80">
                      Kata sandi Super Admin belum diklaim pada server. Anda dapat menetapkan kata sandi terenkripsi (scrypt) sekarang atau mengatur variabel <code className="font-mono">ADMIN_PASSCODE</code> di pengaturan Secrets.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        minLength={6}
                        required
                        value={claimPassword}
                        onChange={(e) => setClaimPassword(e.target.value)}
                        placeholder="Buat kata sandi admin baru (min. 6 karakter)"
                        aria-label="Kata sandi Super Admin baru"
                        className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#26332E]/20 bg-white"
                      />
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg hover:bg-[#087A55] whitespace-nowrap cursor-pointer"
                      >
                        Klaim Sandi Admin
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* 7 ROLE QUICK SWITCHER FOR PREVIEW EVALUATION */}
              <div className="lg:col-span-5 bg-white rounded-xl border border-[#26332E]/10 p-6 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#064E3B]">
                    Pilih Peran Pengguna (7 Role RBAC)
                  </h2>
                  <p className="text-xs text-[#87918A] mt-0.5">
                    Klik salah satu peran di bawah untuk mengisi akun pengujian secara cepat:
                  </p>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      role: 'SUPER_ADMIN' as RoleCode,
                      user: 'superadmin',
                      label: '1. Super Administrator',
                      desc: 'Akses penuh 16 modul, CMS, keuangan & pengaturan.',
                    },
                    {
                      role: 'KEPALA_LEMBAGA' as RoleCode,
                      user: 'direktur',
                      label: '2. Kepala Lembaga / Direktur',
                      desc: 'Dashboard eksekutif, monitoring akademik & laporan.',
                    },
                    {
                      role: 'ADMIN_AKADEMIK' as RoleCode,
                      user: 'akademik',
                      label: '3. Admin Akademik',
                      desc: 'Verifikasi pendaftaran, santri, kelas, jadwal & CMS.',
                    },
                    {
                      role: 'PENGAJAR' as RoleCode,
                      user: 'ustadz.salman',
                      label: '4. Pengajar / Musyrif',
                      desc: 'Absensi halaqah, input setoran hafalan & evaluasi 5 Juz.',
                    },
                    {
                      role: 'BENDAHARA' as RoleCode,
                      user: 'bendahara',
                      label: '5. Bendahara Lembaga',
                      desc: 'Tagihan SPP, verifikasi pembayaran & kas lembaga.',
                    },
                    {
                      role: 'SANTRI' as RoleCode,
                      user: 'farhan.alghifari',
                      label: '6. Portal Santri Aktif',
                      desc: 'Hanya melihat progres hafalan & tagihan miliknya.',
                    },
                    {
                      role: 'WALI_SANTRI' as RoleCode,
                      user: 'wali.farhan',
                      label: '7. Portal Wali Santri',
                      desc: 'Memonitor kehadiran, hafalan & SPP anak yang terhubung.',
                    },
                  ].map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => handleRoleQuickSelect(item.role, item.user)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        loginRole === item.role
                          ? 'bg-[#087A55]/10 border-[#087A55]'
                          : 'bg-[#F8F6EF]/60 border-[#26332E]/10 hover:border-[#087A55]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#064E3B]">
                          {item.label}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-[#087A55]">
                          @{item.user}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#87918A] mt-0.5">
                        {item.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* QUIET INSTITUTIONAL FOOTER */}
      <footer className="bg-[#064E3B] text-[#F8F6EF] border-t border-[#C6A45B]/30 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs">
          <div className="md:col-span-5 space-y-3">
            <div className="text-base font-bold text-white">
              {settings.institution_name}
            </div>
            <p className="text-[#F8F6EF]/80 leading-relaxed max-w-sm">
              {settings.tagline}
            </p>
            <div className="text-[#C6A45B] pt-1">
              {settings.legal_permit_number}
            </div>
          </div>

          <div className="md:col-span-3 space-y-2">
            <div className="font-semibold text-[#C6A45B] mb-2">
              Navigasi Lembaga
            </div>
            <ul className="space-y-1.5 text-[#F8F6EF]/80">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('profil')}
                  className="hover:text-white cursor-pointer"
                >
                  Profil & Sejarah Lembaga
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('program')}
                  className="hover:text-white cursor-pointer"
                >
                  Program Tahsin & Tahfidz
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('madinah')}
                  className="hover:text-white cursor-pointer"
                >
                  Program Sertifikasi 5 Juz Madinah
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('pendaftaran')}
                  className="hover:text-white cursor-pointer"
                >
                  Pendaftaran Santri Baru
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="hover:text-white cursor-pointer"
                >
                  Portal Internal & Wali Santri
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2 text-[#F8F6EF]/80">
            <div className="font-semibold text-[#C6A45B] mb-2">
              Sekretariat & Kontak
            </div>
            <p>{settings.address}</p>
            <p className="font-mono-tabular">WhatsApp: +{settings.whatsapp_number}</p>
            <p>Email: {settings.email}</p>
          </div>
        </div>

        <div className="border-t border-white/10 px-6 py-4 text-center text-[11px] text-[#F8F6EF]/60">
          © {new Date().getFullYear()} {settings.institution_name}. Seluruh Hak Cipta Dilindungi.
        </div>
      </footer>
    </div>
  );
};
