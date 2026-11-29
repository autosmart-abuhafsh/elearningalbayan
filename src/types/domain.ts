export type RoleCode =
  | 'SUPER_ADMIN'
  | 'KEPALA_LEMBAGA'
  | 'ADMIN_AKADEMIK'
  | 'PENGAJAR'
  | 'BENDAHARA'
  | 'SANTRI'
  | 'WALI_SANTRI';

export type InternalModuleId =
  | 'overview'
  | 'admission'
  | 'students'
  | 'teachers'
  | 'programs'
  | 'classes'
  | 'schedules'
  | 'attendance'
  | 'academic'
  | 'tahfidz'
  | 'certification'
  | 'finance'
  | 'announcements'
  | 'cms'
  | 'reports'
  | 'users'
  | 'settings';

export type PublicPageId =
  | 'home'
  | 'profil'
  | 'program'
  | 'madinah'
  | 'pengajar'
  | 'galeri'
  | 'artikel'
  | 'faq'
  | 'kontak'
  | 'pendaftaran'
  | 'login';

export type AdmissionStatus =
  | 'Draft'
  | 'Menunggu Verifikasi'
  | 'Asesmen'
  | 'Diterima'
  | 'Perlu Perbaikan'
  | 'Ditolak'
  | 'Menjadi Santri Aktif';

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa' | 'Terlambat';

export type SetoranType = 'Ziyadah' | 'Murajaah' | "Tasmi'" | 'Ujian Hafalan';

export type RecitationGrade =
  | 'Mumtaz'
  | 'Jayyid Jiddan'
  | 'Jayyid'
  | 'Maqbul'
  | 'Perlu Perbaikan';

export type CertificationStage =
  | '1. Terdaftar'
  | '2. Asesmen Awal'
  | '3. Pembinaan'
  | '4. Menyelesaikan Target Hafalan'
  | '5. Evaluasi Internal'
  | '6. Siap Mengikuti Ujian'
  | '7. Administrasi Sertifikasi'
  | '8. Terdaftar pada Penyelenggara'
  | '9. Mengikuti Ujian'
  | '10. Lulus / Tidak Lulus'
  | '11. Sertifikat Terverifikasi';

export type InvoiceStatus =
  | 'Belum Dibayar'
  | 'Menunggu Verifikasi'
  | 'Lunas'
  | 'Ditolak';

export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  status: 'active' | 'archived';
}

export interface RoleRecord extends BaseEntity {
  code: RoleCode;
  name: string;
  description: string;
}

export interface UserRecord extends BaseEntity {
  username: string;
  email: string;
  password_hash: string;
  role_code: RoleCode;
  linked_student_id?: string;
  linked_parent_id?: string;
  linked_teacher_id?: string;
}

export interface UserProfileRecord extends BaseEntity {
  user_id: string;
  full_name: string;
  phone: string;
  address: string;
  avatar_url?: string;
}

export interface StudentRecord extends BaseEntity {
  nis: string; // ID Santri otomatis e.g. ALB-2026-001
  full_name: string;
  nik: string;
  birth_place: string;
  birth_date: string;
  gender: 'Laki-laki' | 'Perempuan';
  address: string;
  phone_whatsapp: string;
  email: string;
  guardian_name: string;
  guardian_relation: string;
  guardian_whatsapp: string;
  program_id: string;
  class_id: string;
  teacher_id: string;
  join_date: string;
  education_history: string;
  special_notes: string;
  target_juz: number;
}

export interface ParentRecord extends BaseEntity {
  full_name: string;
  relation: string;
  phone_whatsapp: string;
  email: string;
  address: string;
}

export interface StudentParentLink extends BaseEntity {
  student_id: string;
  parent_id: string;
}

export interface TeacherRecord extends BaseEntity {
  nip: string; // ID Pengajar e.g. MUS-2026-01
  full_name: string;
  role_title: string;
  phone_whatsapp: string;
  email: string;
  competency: string;
  teaching_experience: string;
  sanad_certification: string;
  assigned_program_ids: string[];
  assigned_class_ids: string[];
  bio: string;
}

export interface AdmissionRecord extends BaseEntity {
  registration_number: string; // REG-2026-XXXX
  full_name: string;
  nik: string;
  birth_place: string;
  birth_date: string;
  gender: 'Laki-laki' | 'Perempuan';
  address: string;
  phone_whatsapp: string;
  email: string;
  guardian_name: string;
  guardian_relation: string;
  guardian_whatsapp: string;
  guardian_address: string;
  quran_reading_level: 'Pemula / Iqra' | 'Lancar Belum Bertajwid' | 'Lancar Bertajwid';
  tahsin_history: string;
  tahfidz_experience: string;
  current_memorization_juz: number;
  target_memorization_juz: number;
  program_id: string;
  admission_status: AdmissionStatus;
  assessment_notes: string;
  assessment_date?: string;
  converted_student_id?: string;
}

export interface ProgramRecord extends BaseEntity {
  slug: string;
  name: string;
  category: 'Tahsin' | 'Tahfidz' | 'Murajaah' | 'Persiapan 5 Juz' | 'Program Madinah';
  short_description: string;
  full_description: string;
  objectives: string[];
  target_audience: string;
  requirements: string[];
  methodology: string;
  schedule_summary: string;
  duration: string;
  tuition_fee: number;
  registration_fee: number;
  target_juz: number;
  is_featured: boolean;
}

export interface ClassRecord extends BaseEntity {
  code: string;
  name: string;
  level: 'Dasar' | 'Menengah' | 'Lanjutan' | 'Intensif Madinah';
  program_id: string;
  teacher_id: string;
  capacity: number;
  room: string;
}

export interface ClassStudentRecord extends BaseEntity {
  class_id: string;
  student_id: string;
  academic_year: string;
}

export interface ScheduleRecord extends BaseEntity {
  day_of_week: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Ahad';
  start_time: string;
  end_time: string;
  class_id: string;
  teacher_id: string;
  room: string;
  activity_type: 'Tahsin & Talaqqi' | 'Setoran Ziyadah' | 'Murajaah Terstruktur' | "Tasmi' & Evaluasi" | 'Kajian Adab Al-Quran';
}

export interface AttendanceRecord extends BaseEntity {
  date: string; // YYYY-MM-DD
  student_id: string;
  class_id: string;
  teacher_id: string;
  attendance_status: AttendanceStatus;
  notes: string;
}

export interface MemorizationRecord extends BaseEntity {
  student_id: string;
  teacher_id: string;
  date: string;
  surah_name: string;
  surah_number: number;
  ayah_start: number;
  ayah_end: number;
  juz_number: number;
  setoran_type: SetoranType;
  fluency_score: number; // 0-100
  tajwid_score: number; // 0-100
  makhraj_score: number; // 0-100
  grade: RecitationGrade;
  teacher_notes: string;
  is_juz_completed: boolean;
}

export interface MemorizationTargetRecord extends BaseEntity {
  student_id: string;
  teacher_id: string;
  daily_target: string;
  weekly_target: string;
  monthly_target: string;
  semester_target_juz: number;
  target_5_juz_list: number[]; // e.g., [30, 29, 28, 1, 2]
  mentor_notes: string;
}

export interface EvaluationRecord extends BaseEntity {
  student_id: string;
  teacher_id: string;
  evaluation_date: string;
  evaluation_type: 'Evaluasi Bulanan' | 'Ujian Juz Internal' | 'Simulasi Pra-Madinah';
  juz_evaluated: number;
  total_score: number;
  grade: RecitationGrade;
  passed_internal_evaluation: boolean;
  evaluator_notes: string;
}

export interface CertificationCandidateRecord extends BaseEntity {
  candidate_code: string; // MDN-2026-001
  student_id: string;
  mentor_teacher_id: string;
  target_juz_list: number[];
  start_mentoring_date: string;
  current_stage: CertificationStage;
  internal_evaluation_passed: boolean;
  official_exam_status: 'Belum Ujian' | 'Terdaftar Ujian Resmi' | 'Lulus Sertifikasi Resmi' | 'Perlu Mengulang';
  official_certificate_verified: boolean;
  organizer_name: string;
  exam_location: string;
  estimated_departure_date: string;
  evaluation_notes: string;
}

export interface CertificationDocumentRecord extends BaseEntity {
  candidate_id: string;
  document_type:
    | 'Identitas Peserta (KTP/KK/Paspor)'
    | 'Dokumen Administrasi Internal'
    | 'Bukti Pendaftaran Penyelenggara'
    | 'Bukti Pembayaran Program'
    | 'Dokumen Perjalanan'
    | 'Sertifikat Resmi Madinah';
  document_title: string;
  file_reference: string;
  verification_status: 'Menunggu Verifikasi' | 'Terverifikasi' | 'Perlu Perbaikan';
  verified_by?: string;
}

export interface CertificationResultRecord extends BaseEntity {
  candidate_id: string;
  exam_date: string;
  examiner_authority: string;
  juz_tested: string;
  final_score: number;
  grade: RecitationGrade;
  is_official_madinah_certificate: boolean;
  certificate_number: string;
  notes: string;
}

export interface InvoiceRecord extends BaseEntity {
  invoice_number: string; // INV-2026-XXXX
  student_id: string;
  invoice_type:
    | 'Biaya Pendaftaran'
    | 'SPP Bulanan'
    | 'Biaya Program'
    | 'Biaya Buku & Mushaf'
    | 'Biaya Kegiatan'
    | 'Biaya Pembinaan Program Madinah';
  title: string;
  amount: number;
  due_date: string;
  invoice_status: InvoiceStatus;
  period_month: string;
}

export interface PaymentRecord extends BaseEntity {
  transaction_number: string; // TRX-2026-XXXX
  invoice_id: string;
  student_id: string;
  amount: number;
  payment_date: string;
  payment_method: 'Transfer Bank BSI' | 'QRIS Lembaga' | 'Tunai Bendahara';
  proof_reference: string;
  verification_status: InvoiceStatus;
  verified_by?: string;
}

export interface IncomeRecord extends BaseEntity {
  reference_number: string;
  category: 'Pembayaran Santri' | 'Donasi Wakaf Al-Quran' | 'Infak Pendidikan' | 'Sumber Lainnya';
  title: string;
  amount: number;
  transaction_date: string;
  notes: string;
}

export interface ExpenseRecord extends BaseEntity {
  reference_number: string;
  category: 'Honor Pengajar / Musyrif' | 'Operasional Lembaga' | 'Perlengkapan & Mushaf' | 'Kegiatan Tasmi & Evaluasi' | 'Pengeluaran Lainnya';
  title: string;
  amount: number;
  transaction_date: string;
  recipient: string;
  notes: string;
}

export interface AnnouncementRecord extends BaseEntity {
  title: string;
  category:
    | 'Pengumuman Umum'
    | 'Pengumuman Akademik'
    | 'Jadwal Setoran'
    | 'Jadwal Evaluasi'
    | 'Informasi Pembayaran'
    | 'Informasi Program Madinah'
    | 'Agenda Kegiatan';
  content: string;
  publish_date: string;
  target_roles: RoleCode[];
  is_pinned: boolean;
}

export interface ArticleRecord extends BaseEntity {
  slug: string;
  title: string;
  category: 'Tahsin' | 'Tahfidz' | 'Murajaah' | 'Kabar Lembaga' | 'Program Madinah';
  excerpt: string;
  content: string;
  author_name: string;
  publish_date: string;
  image_url: string;
  read_time_minutes: number;
}

export interface GalleryRecord extends BaseEntity {
  title: string;
  category: 'Pembelajaran' | "Tasmi' & Evaluasi" | 'Program Madinah' | 'Kegiatan Santri';
  caption: string;
  event_date: string;
  image_url: string;
}

export interface TestimonialRecord extends BaseEntity {
  person_name: string;
  person_role: string; // e.g., "Wali Santri Kelas Tahfidz", "Alumni Program 5 Juz"
  program_name: string;
  quote: string;
  outcome_highlight: string;
  is_approved_for_public: boolean;
}

export interface InstitutionSettingsRecord extends BaseEntity {
  institution_name: string;
  tagline: string;
  hero_headline: string;
  hero_subheadline: string;
  history_summary: string;
  vision: string;
  missions: string[];
  educational_values: string[];
  learning_methodology: string;
  director_name: string;
  director_message: string;
  legal_permit_number: string;
  whatsapp_number: string;
  email: string;
  address: string;
  madinah_organizer_partner: string;
  madinah_program_disclaimer: string;
  madinah_estimated_cost_note: string;
  seo_title: string;
  seo_description: string;
  faq_items: { question: string; answer: string; category: string }[];
}

export interface ActivityLogRecord extends BaseEntity {
  actor_user_id: string;
  actor_name: string;
  actor_role: RoleCode;
  action: string;
  module: string;
  target_id: string;
  description: string;
}

export interface RelationalDatabaseSchema {
  users: UserRecord[];
  roles: RoleRecord[];
  user_profiles: UserProfileRecord[];
  students: StudentRecord[];
  parents: ParentRecord[];
  student_parent: StudentParentLink[];
  teachers: TeacherRecord[];
  admissions: AdmissionRecord[];
  programs: ProgramRecord[];
  classes: ClassRecord[];
  class_students: ClassStudentRecord[];
  schedules: ScheduleRecord[];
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
  testimonials: TestimonialRecord[];
  institution_settings: InstitutionSettingsRecord[];
  activity_logs: ActivityLogRecord[];
}
