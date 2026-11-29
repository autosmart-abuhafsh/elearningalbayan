import express, { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import * as dotenv from 'dotenv';
import {
  appendActivityLog,
  AuthTokenPayload,
  getDb,
  hashPassword,
  saveDb,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from './src/server/db.ts';
import {
  canRoleAccessModule,
  evaluateRecitationGrade,
  validateAdmissionInput,
} from './src/utils/tahfidzLogic.ts';
import {
  AdmissionStatus,
  AttendanceStatus,
  CertificationStage,
  InternalModuleId,
  InvoiceStatus,
  RoleCode,
  SetoranType,
} from './src/types/domain.ts';

dotenv.config();

interface AuthenticatedRequest extends Request {
  auth?: AuthTokenPayload;
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi login diperlukan. Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Token sesi tidak valid atau telah berakhir.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireModule(moduleId: InternalModuleId) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: 'Tidak terautentikasi.' });
      return;
    }
    if (!canRoleAccessModule(req.auth.role, moduleId)) {
      res.status(403).json({
        error: `Akses ditolak: Role ${req.auth.role} tidak memiliki izin ke modul ${moduleId}.`,
      });
      return;
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // ============================================================================
  // 1. PUBLIC ENDPOINTS (NO AUTH REQUIRED)
  // ============================================================================

  app.get('/api/public/bootstrap', (_req: Request, res: Response) => {
    const db = getDb();
    const settings = db.institution_settings[0];
    const activeStudents = db.students.filter((s) => s.status === 'active');
    const activeTeachers = db.teachers.filter((t) => t.status === 'active');
    const activePrograms = db.programs.filter((p) => p.status === 'active');
    const activeCandidates = db.certification_candidates.filter(
      (c) => c.status === 'active'
    );
    const passedInternalEvalCount = activeCandidates.filter(
      (c) => c.internal_evaluation_passed
    ).length;

    const superAdmin = db.users.find((u) => u.role_code === 'SUPER_ADMIN');
    const isAdminPasswordConfigured = Boolean(
      (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) ||
        (superAdmin && superAdmin.password_hash.length > 0)
    );

    res.json({
      settings,
      statistics: {
        verifiedStudentsCount: activeStudents.length,
        verifiedTeachersCount: activeTeachers.length,
        activeProgramsCount: activePrograms.length,
        madinahCandidatesCount: activeCandidates.length,
        passedInternal5JuzCount: passedInternalEvalCount,
        totalMemorizationRecordsCount: db.memorization_records.filter(
          (m) => m.status === 'active'
        ).length,
      },
      programs: activePrograms,
      teachers: activeTeachers,
      galleries: db.galleries.filter((g) => g.status === 'active'),
      testimonials: db.testimonials.filter(
        (t) => t.status === 'active' && t.is_approved_for_public
      ),
      articles: db.articles.filter((a) => a.status === 'active'),
      roles: db.roles,
      authStatus: {
        isAdminPasswordConfigured,
        isPreviewSeedMode: true,
      },
    });
  });

  app.post('/api/public/admissions', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const validation = validateAdmissionInput(body);
    if (!validation.valid) {
      res.status(400).json({
        error: validation.errors.join(' '),
        errors: validation.errors,
      });
      return;
    }

    const db = getDb();
    const now = new Date().toISOString();
    const seq = String(db.admissions.length + 101).padStart(4, '0');
    const registration_number = `REG-2026-${seq}`;

    const newAdmission = {
      id: `adm-${Date.now()}`,
      registration_number,
      full_name: String(body.full_name).trim(),
      nik: String(body.nik || '-').trim(),
      birth_place: String(body.birth_place).trim(),
      birth_date: String(body.birth_date).trim(),
      gender:
        body.gender === 'Perempuan'
          ? ('Perempuan' as const)
          : ('Laki-laki' as const),
      address: String(body.address).trim(),
      phone_whatsapp: String(body.phone_whatsapp).trim(),
      email: String(body.email || '').trim(),
      guardian_name: String(body.guardian_name).trim(),
      guardian_relation: String(body.guardian_relation || 'Orang Tua').trim(),
      guardian_whatsapp: String(body.guardian_whatsapp).trim(),
      guardian_address: String(body.guardian_address || body.address).trim(),
      quran_reading_level:
        body.quran_reading_level === 'Pemula / Iqra' ||
        body.quran_reading_level === 'Lancar Belum Bertajwid' ||
        body.quran_reading_level === 'Lancar Bertajwid'
          ? body.quran_reading_level
          : ('Lancar Belum Bertajwid' as const),
      tahsin_history: String(body.tahsin_history || 'Belum ada').trim(),
      tahfidz_experience: String(body.tahfidz_experience || 'Pemula').trim(),
      current_memorization_juz: Number(body.current_memorization_juz || 0),
      target_memorization_juz: Number(body.target_memorization_juz || 5),
      program_id: String(body.program_id).trim(),
      admission_status: 'Menunggu Verifikasi' as AdmissionStatus,
      assessment_notes: 'Pendaftaran online diterima, menunggu jadwal verifikasi dan asesmen.',
      created_at: now,
      updated_at: now,
      status: 'active' as const,
    };

    db.admissions.unshift(newAdmission);
    appendActivityLog(db, {
      actor_user_id: 'public-applicant',
      actor_name: newAdmission.full_name,
      actor_role: 'SANTRI',
      action: 'CREATE_ADMISSION',
      module: 'admission',
      target_id: newAdmission.id,
      description: `Pendaftaran santri baru online: ${newAdmission.full_name} (${registration_number}).`,
    });
    saveDb(db);

    res.status(201).json({
      message: 'Pendaftaran berhasil disimpan.',
      admission: newAdmission,
    });
  });

  // ============================================================================
  // 2. AUTHENTICATION & FIRST-RUN ADMIN CLAIM
  // ============================================================================

  app.post('/api/auth/claim-admin', (req: Request, res: Response) => {
    const { newPassword } = req.body ?? {};
    if (!newPassword || String(newPassword).trim().length < 6) {
      res
        .status(400)
        .json({ error: 'Kata sandi administrator minimal 6 karakter.' });
      return;
    }

    const db = getDb();
    const superAdmin = db.users.find((u) => u.role_code === 'SUPER_ADMIN');
    if (!superAdmin) {
      res.status(404).json({ error: 'Akun Super Admin tidak ditemukan.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode || superAdmin.password_hash.length > 0) {
      res.status(409).json({
        error: 'Kata sandi Super Admin sudah diklaim atau dikonfigurasi.',
      });
      return;
    }

    superAdmin.password_hash = hashPassword(String(newPassword).trim());
    superAdmin.updated_at = new Date().toISOString();
    appendActivityLog(db, {
      actor_user_id: superAdmin.id,
      actor_name: 'Super Administrator',
      actor_role: 'SUPER_ADMIN',
      action: 'CLAIM_ADMIN_PASSWORD',
      module: 'settings',
      target_id: superAdmin.id,
      description: 'Inisialisasi kata sandi Super Administrator pertama kali.',
    });
    saveDb(db);

    const profile = db.user_profiles.find((p) => p.user_id === superAdmin.id);
    const token = signAuthToken({
      userId: superAdmin.id,
      username: superAdmin.username,
      role: superAdmin.role_code,
      fullName: profile?.full_name || superAdmin.username,
    });

    res.json({
      token,
      user: {
        id: superAdmin.id,
        username: superAdmin.username,
        email: superAdmin.email,
        role: superAdmin.role_code,
        fullName: profile?.full_name || superAdmin.username,
      },
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { usernameOrEmail, password, roleCode } = req.body ?? {};
    const db = getDb();

    let user = db.users.find(
      (u) =>
        u.status === 'active' &&
        (u.username.toLowerCase() === String(usernameOrEmail || '').toLowerCase() ||
          u.email.toLowerCase() === String(usernameOrEmail || '').toLowerCase())
    );

    if (!user && roleCode) {
      user = db.users.find(
        (u) => u.status === 'active' && u.role_code === roleCode
      );
    }

    if (!user) {
      res.status(401).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (user.role_code === 'SUPER_ADMIN' && envPasscode) {
      if (password !== envPasscode) {
        res.status(401).json({ error: 'Kata sandi administrator tidak sesuai.' });
        return;
      }
    } else if (user.password_hash && user.password_hash.length > 0) {
      if (!password || !verifyPassword(String(password), user.password_hash)) {
        res.status(401).json({ error: 'Kata sandi yang dimasukkan salah.' });
        return;
      }
    }

    const profile = db.user_profiles.find((p) => p.user_id === user.id);
    const fullName = profile?.full_name || user.username;
    const token = signAuthToken({
      userId: user.id,
      username: user.username,
      role: user.role_code,
      fullName,
      linkedStudentId: user.linked_student_id,
      linkedParentId: user.linked_parent_id,
      linkedTeacherId: user.linked_teacher_id,
    });

    appendActivityLog(db, {
      actor_user_id: user.id,
      actor_name: fullName,
      actor_role: user.role_code,
      action: 'USER_LOGIN',
      module: 'overview',
      target_id: user.id,
      description: `Login berhasil sebagai ${user.role_code} (${fullName}).`,
    });
    saveDb(db);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role_code,
        fullName,
        linkedStudentId: user.linked_student_id,
        linkedParentId: user.linked_parent_id,
        linkedTeacherId: user.linked_teacher_id,
      },
    });
  });

  // ============================================================================
  // 3. PROTECTED MANAGEMENT SYSTEM WORKSPACE SNAPSHOT (RBAC FILTERED)
  // ============================================================================

  app.get(
    '/api/workspace',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const auth = req.auth!;
      const db = getDb();

      // Strict row-level data isolation for SANTRI and WALI_SANTRI
      const isStudentOrParent =
        auth.role === 'SANTRI' || auth.role === 'WALI_SANTRI';

      let allowedStudentIds: Set<string> | null = null;
      if (auth.role === 'SANTRI' && auth.linkedStudentId) {
        allowedStudentIds = new Set([auth.linkedStudentId]);
      } else if (auth.role === 'WALI_SANTRI') {
        const links = db.student_parent.filter(
          (sp) =>
            sp.status === 'active' &&
            (sp.parent_id === auth.linkedParentId ||
              sp.student_id === auth.linkedStudentId)
        );
        allowedStudentIds = new Set(links.map((l) => l.student_id));
        if (auth.linkedStudentId) {
          allowedStudentIds.add(auth.linkedStudentId);
        }
      }

      const filterByStudent = <T extends { student_id: string }>(items: T[]) => {
        if (!allowedStudentIds) return items;
        return items.filter((item) => allowedStudentIds!.has(item.student_id));
      };

      const visibleStudents = allowedStudentIds
        ? db.students.filter((s) => allowedStudentIds!.has(s.id))
        : db.students;

      const visibleAnnouncements = db.announcements.filter(
        (ann) =>
          ann.status === 'active' && ann.target_roles.includes(auth.role)
      );

      const visibleCandidates = filterByStudent(db.certification_candidates);
      const visibleCandidateIds = new Set(visibleCandidates.map((c) => c.id));

      res.json({
        currentUser: auth,
        roles: db.roles,
        users:
          auth.role === 'SUPER_ADMIN'
            ? db.users.map((u) => ({
                id: u.id,
                username: u.username,
                email: u.email,
                role_code: u.role_code,
                linked_student_id: u.linked_student_id,
                linked_teacher_id: u.linked_teacher_id,
                linked_parent_id: u.linked_parent_id,
                status: u.status,
                created_at: u.created_at,
                full_name:
                  db.user_profiles.find((p) => p.user_id === u.id)?.full_name ||
                  u.username,
              }))
            : [],
        students: visibleStudents,
        parents: isStudentOrParent
          ? db.parents.filter((p) => p.id === auth.linkedParentId)
          : db.parents,
        student_parent: db.student_parent,
        teachers: db.teachers,
        programs: db.programs,
        classes: db.classes,
        class_students: db.class_students,
        schedules: db.schedules,
        admissions: isStudentOrParent ? [] : db.admissions,
        attendance: filterByStudent(db.attendance),
        memorization_records: filterByStudent(db.memorization_records),
        memorization_targets: filterByStudent(db.memorization_targets),
        evaluations: filterByStudent(db.evaluations),
        certification_candidates: visibleCandidates,
        certification_documents: db.certification_documents.filter((d) =>
          visibleCandidateIds.has(d.candidate_id)
        ),
        certification_results: db.certification_results.filter((r) =>
          visibleCandidateIds.has(r.candidate_id)
        ),
        invoices: filterByStudent(db.invoices),
        payments: filterByStudent(db.payments),
        income:
          canRoleAccessModule(auth.role, 'finance') && !isStudentOrParent
            ? db.income
            : [],
        expenses:
          canRoleAccessModule(auth.role, 'finance') && !isStudentOrParent
            ? db.expenses
            : [],
        announcements: visibleAnnouncements,
        articles: db.articles,
        galleries: db.galleries,
        testimonials: db.testimonials,
        institution_settings: db.institution_settings,
        activity_logs:
          auth.role === 'SUPER_ADMIN' || auth.role === 'KEPALA_LEMBAGA'
            ? db.activity_logs.slice(0, 60)
            : [],
      });
    }
  );

  // ============================================================================
  // 4. ADMISSION WORKFLOW & CONVERSION TO ACTIVE STUDENT
  // ============================================================================

  app.put(
    '/api/admissions/:id/status',
    requireAuth,
    requireModule('admission'),
    (req: AuthenticatedRequest, res: Response) => {
      const { id } = req.params;
      const { admission_status, assessment_notes, assessment_date } =
        req.body ?? {};
      const db = getDb();
      const admission = db.admissions.find((a) => a.id === id);
      if (!admission) {
        res.status(404).json({ error: 'Data pendaftar tidak ditemukan.' });
        return;
      }

      if (admission_status) {
        admission.admission_status = admission_status as AdmissionStatus;
      }
      if (typeof assessment_notes === 'string') {
        admission.assessment_notes = assessment_notes.trim();
      }
      if (typeof assessment_date === 'string') {
        admission.assessment_date = assessment_date;
      }
      admission.updated_at = new Date().toISOString();

      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'UPDATE_ADMISSION_STATUS',
        module: 'admission',
        target_id: admission.id,
        description: `Memperbarui status pendaftaran ${admission.full_name} menjadi "${admission.admission_status}".`,
      });
      saveDb(db);
      res.json({ admission });
    }
  );

  app.post(
    '/api/admissions/:id/convert',
    requireAuth,
    requireModule('admission'),
    (req: AuthenticatedRequest, res: Response) => {
      const { id } = req.params;
      const { class_id, teacher_id } = req.body ?? {};
      const db = getDb();
      const admission = db.admissions.find((a) => a.id === id);
      if (!admission) {
        res.status(404).json({ error: 'Data pendaftar tidak ditemukan.' });
        return;
      }

      if (admission.converted_student_id) {
        res.status(400).json({
          error: 'Pendaftar ini sudah diaktifkan menjadi santri.',
        });
        return;
      }

      const now = new Date().toISOString();
      const studentSeq = String(db.students.length + 1).padStart(3, '0');
      const nis = `ALB-2026-${studentSeq}`;
      const selectedClass =
        db.classes.find((c) => c.id === class_id) ||
        db.classes.find((c) => c.program_id === admission.program_id) ||
        db.classes[0];
      const selectedTeacherId =
        teacher_id || selectedClass?.teacher_id || db.teachers[0]?.id || 'tea-1';

      const newStudentId = `stu-${Date.now()}`;
      const newStudent = {
        id: newStudentId,
        nis,
        full_name: admission.full_name,
        nik: admission.nik,
        birth_place: admission.birth_place,
        birth_date: admission.birth_date,
        gender: admission.gender,
        address: admission.address,
        phone_whatsapp: admission.phone_whatsapp,
        email: admission.email || `${nis.toLowerCase()}@albayan-tahfidz.sch.id`,
        guardian_name: admission.guardian_name,
        guardian_relation: admission.guardian_relation,
        guardian_whatsapp: admission.guardian_whatsapp,
        program_id: admission.program_id,
        class_id: selectedClass?.id || 'cls-1',
        teacher_id: selectedTeacherId,
        join_date: now.slice(0, 10),
        education_history: admission.tahsin_history,
        special_notes: `Diaktifkan dari pendaftaran ${admission.registration_number}. ${admission.assessment_notes}`,
        target_juz: admission.target_memorization_juz || 5,
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };

      db.students.unshift(newStudent);

      // Link class_students
      db.class_students.push({
        id: `cs-${Date.now()}`,
        class_id: newStudent.class_id,
        student_id: newStudent.id,
        academic_year: '2026/2027',
        created_at: now,
        updated_at: now,
        status: 'active',
      });

      // Create initial memorization target
      db.memorization_targets.push({
        id: `tgt-${Date.now()}`,
        student_id: newStudent.id,
        teacher_id: newStudent.teacher_id,
        daily_target: '1/2 Halaman Ziyadah + Murajaah Harian',
        weekly_target: 'Setoran 2 Halaman & Murajaah Juz 30',
        monthly_target: 'Penyelesaian Target Bulanan',
        semester_target_juz: newStudent.target_juz,
        target_5_juz_list: [30, 29, 28, 27, 26],
        mentor_notes: 'Target awal santri baru aktif.',
        created_at: now,
        updated_at: now,
        status: 'active',
      });

      // Mark admission as converted
      admission.admission_status = 'Menjadi Santri Aktif';
      admission.converted_student_id = newStudent.id;
      admission.updated_at = now;

      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'CONVERT_ADMISSION_TO_STUDENT',
        module: 'admission',
        target_id: newStudent.id,
        description: `Mengaktifkan pendaftar ${admission.full_name} menjadi Santri Aktif (${nis}).`,
      });
      saveDb(db);

      res.status(201).json({
        student: newStudent,
        admission,
      });
    }
  );

  // ============================================================================
  // 5. STUDENT & TEACHER MANAGEMENT
  // ============================================================================

  app.post(
    '/api/students',
    requireAuth,
    requireModule('students'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body ?? {};
      if (!body.full_name || String(body.full_name).trim().length < 3) {
        res.status(400).json({ error: 'Nama lengkap santri wajib diisi.' });
        return;
      }

      const db = getDb();
      const now = new Date().toISOString();
      const seq = String(db.students.length + 1).padStart(3, '0');
      const nis = `ALB-2026-${seq}`;

      const newStudent = {
        id: `stu-${Date.now()}`,
        nis,
        full_name: String(body.full_name).trim(),
        nik: String(body.nik || '-').trim(),
        birth_place: String(body.birth_place || 'Bandung').trim(),
        birth_date: String(body.birth_date || '2012-01-01').trim(),
        gender:
          body.gender === 'Perempuan'
            ? ('Perempuan' as const)
            : ('Laki-laki' as const),
        address: String(body.address || 'Kota Bandung').trim(),
        phone_whatsapp: String(body.phone_whatsapp || '081200000000').trim(),
        email: String(body.email || `${nis.toLowerCase()}@albayan-tahfidz.sch.id`).trim(),
        guardian_name: String(body.guardian_name || 'Wali Santri').trim(),
        guardian_relation: String(body.guardian_relation || 'Orang Tua').trim(),
        guardian_whatsapp: String(body.guardian_whatsapp || '081200000000').trim(),
        program_id: String(body.program_id || db.programs[0]?.id || 'prog-tahfidz'),
        class_id: String(body.class_id || db.classes[0]?.id || 'cls-1'),
        teacher_id: String(body.teacher_id || db.teachers[0]?.id || 'tea-1'),
        join_date: String(body.join_date || now.slice(0, 10)),
        education_history: String(body.education_history || '-').trim(),
        special_notes: String(body.special_notes || '').trim(),
        target_juz: Number(body.target_juz || 5),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };

      db.students.unshift(newStudent);
      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'CREATE_STUDENT',
        module: 'students',
        target_id: newStudent.id,
        description: `Menambahkan data santri baru: ${newStudent.full_name} (${nis}).`,
      });
      saveDb(db);

      res.status(201).json({ student: newStudent });
    }
  );

  app.put(
    '/api/students/:id',
    requireAuth,
    requireModule('students'),
    (req: AuthenticatedRequest, res: Response) => {
      const { id } = req.params;
      const body = req.body ?? {};
      const db = getDb();
      const student = db.students.find((s) => s.id === id);
      if (!student) {
        res.status(404).json({ error: 'Santri tidak ditemukan.' });
        return;
      }

      Object.assign(student, {
        full_name: body.full_name ?? student.full_name,
        program_id: body.program_id ?? student.program_id,
        class_id: body.class_id ?? student.class_id,
        teacher_id: body.teacher_id ?? student.teacher_id,
        guardian_name: body.guardian_name ?? student.guardian_name,
        guardian_whatsapp: body.guardian_whatsapp ?? student.guardian_whatsapp,
        special_notes: body.special_notes ?? student.special_notes,
        target_juz: body.target_juz ? Number(body.target_juz) : student.target_juz,
        status: body.status ?? student.status,
        updated_at: new Date().toISOString(),
      });

      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'UPDATE_STUDENT',
        module: 'students',
        target_id: student.id,
        description: `Memperbarui profil santri ${student.full_name} (${student.nis}).`,
      });
      saveDb(db);
      res.json({ student });
    }
  );

  app.post(
    '/api/teachers',
    requireAuth,
    requireModule('teachers'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body ?? {};
      if (!body.full_name || String(body.full_name).trim().length < 3) {
        res.status(400).json({ error: 'Nama pengajar wajib diisi.' });
        return;
      }

      const db = getDb();
      const now = new Date().toISOString();
      const seq = String(db.teachers.length + 1).padStart(2, '0');
      const nip = `MUS-2026-${seq}`;

      const newTeacher = {
        id: `tea-${Date.now()}`,
        nip,
        full_name: String(body.full_name).trim(),
        role_title: String(body.role_title || 'Musyrif Tahfidz & Tahsin').trim(),
        phone_whatsapp: String(body.phone_whatsapp || '081200000000').trim(),
        email: String(body.email || `${nip.toLowerCase()}@albayan-tahfidz.sch.id`).trim(),
        competency: String(body.competency || "Hafidz Al-Qur'an & Sanad Tajwid").trim(),
        teaching_experience: String(body.teaching_experience || '5 Tahun').trim(),
        sanad_certification: String(body.sanad_certification || 'Syahadah Tahfidz & Matan Jazariyah').trim(),
        assigned_program_ids: Array.isArray(body.assigned_program_ids)
          ? body.assigned_program_ids
          : ['prog-tahfidz'],
        assigned_class_ids: Array.isArray(body.assigned_class_ids)
          ? body.assigned_class_ids
          : [],
        bio: String(body.bio || 'Pengajar aktif TPQ Tahfidz Al Bayan.').trim(),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };

      db.teachers.push(newTeacher);
      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'CREATE_TEACHER',
        module: 'teachers',
        target_id: newTeacher.id,
        description: `Menambahkan data pengajar/musyrif: ${newTeacher.full_name} (${nip}).`,
      });
      saveDb(db);
      res.status(201).json({ teacher: newTeacher });
    }
  );

  // ============================================================================
  // 6. ACADEMIC: CLASSES, SCHEDULES & ATTENDANCE
  // ============================================================================

  app.post(
    '/api/classes',
    requireAuth,
    requireModule('classes'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body ?? {};
      if (!body.name) {
        res.status(400).json({ error: 'Nama kelas wajib diisi.' });
        return;
      }
      const db = getDb();
      const now = new Date().toISOString();
      const newClass = {
        id: `cls-${Date.now()}`,
        code: String(body.code || `KLS-${db.classes.length + 1}`).trim(),
        name: String(body.name).trim(),
        level: (body.level || 'Menengah') as
          | 'Dasar'
          | 'Menengah'
          | 'Lanjutan'
          | 'Intensif Madinah',
        program_id: String(body.program_id || db.programs[0]?.id || 'prog-tahfidz'),
        teacher_id: String(body.teacher_id || db.teachers[0]?.id || 'tea-1'),
        capacity: Number(body.capacity || 15),
        room: String(body.room || 'Ruang Halaqah Utama').trim(),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };
      db.classes.push(newClass);
      saveDb(db);
      res.status(201).json({ classRecord: newClass });
    }
  );

  app.post(
    '/api/schedules',
    requireAuth,
    requireModule('schedules'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body ?? {};
      const db = getDb();
      const now = new Date().toISOString();
      const newSchedule = {
        id: `sch-${Date.now()}`,
        day_of_week: (body.day_of_week || 'Senin') as
          | 'Senin'
          | 'Selasa'
          | 'Rabu'
          | 'Kamis'
          | 'Jumat'
          | 'Sabtu'
          | 'Ahad',
        start_time: String(body.start_time || '15:30'),
        end_time: String(body.end_time || '17:30'),
        class_id: String(body.class_id || db.classes[0]?.id || 'cls-1'),
        teacher_id: String(body.teacher_id || db.teachers[0]?.id || 'tea-1'),
        room: String(body.room || 'Ruang Halaqah 1'),
        activity_type: (body.activity_type || 'Setoran Ziyadah') as
          | 'Tahsin & Talaqqi'
          | 'Setoran Ziyadah'
          | 'Murajaah Terstruktur'
          | "Tasmi' & Evaluasi"
          | 'Kajian Adab Al-Quran',
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };
      db.schedules.push(newSchedule);
      saveDb(db);
      res.status(201).json({ schedule: newSchedule });
    }
  );

  app.post(
    '/api/attendance',
    requireAuth,
    requireModule('attendance'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body ?? {};
      if (!body.student_id || !body.date) {
        res.status(400).json({ error: 'Santri dan tanggal wajib dipilih.' });
        return;
      }

      const db = getDb();
      const now = new Date().toISOString();
      const student = db.students.find((s) => s.id === body.student_id);

      const existing = db.attendance.find(
        (a) => a.student_id === body.student_id && a.date === body.date
      );

      if (existing) {
        existing.attendance_status = (body.attendance_status ||
          'Hadir') as AttendanceStatus;
        existing.notes = String(body.notes || '').trim();
        existing.updated_at = now;
        saveDb(db);
        res.json({ attendance: existing });
        return;
      }

      const newAttendance = {
        id: `att-${Date.now()}`,
        date: String(body.date),
        student_id: String(body.student_id),
        class_id: String(body.class_id || student?.class_id || 'cls-1'),
        teacher_id: String(body.teacher_id || student?.teacher_id || 'tea-1'),
        attendance_status: (body.attendance_status || 'Hadir') as AttendanceStatus,
        notes: String(body.notes || '').trim(),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };

      db.attendance.unshift(newAttendance);
      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'RECORD_ATTENDANCE',
        module: 'attendance',
        target_id: newAttendance.id,
        description: `Mencatat kehadiran ${student?.full_name || body.student_id}: ${newAttendance.attendance_status} (${newAttendance.date}).`,
      });
      saveDb(db);
      res.status(201).json({ attendance: newAttendance });
    }
  );

  // ============================================================================
  // 7. TAHFIDZ MANAGEMENT: SETORAN, TARGETS & INTERNAL EVALUATIONS
  // ============================================================================

  app.post(
    '/api/tahfidz/setoran',
    requireAuth,
    requireModule('tahfidz'),
    (req: AuthenticatedRequest, res: Response) => {
      if (req.auth!.role === 'SANTRI' || req.auth!.role === 'WALI_SANTRI') {
        res
          .status(403)
          .json({ error: 'Hanya pengajar atau admin yang dapat mencatat setoran.' });
        return;
      }

      const body = req.body ?? {};
      if (!body.student_id || !body.surah_name) {
        res.status(400).json({ error: 'Santri dan nama surah wajib diisi.' });
        return;
      }

      const db = getDb();
      const now = new Date().toISOString();
      const fluency = Number(body.fluency_score ?? 90);
      const tajwid = Number(body.tajwid_score ?? 90);
      const makhraj = Number(body.makhraj_score ?? 90);
      const evaluated = evaluateRecitationGrade(fluency, tajwid, makhraj);

      const newRecord = {
        id: `mem-${Date.now()}`,
        student_id: String(body.student_id),
        teacher_id: String(
          body.teacher_id || req.auth!.linkedTeacherId || 'tea-1'
        ),
        date: String(body.date || now.slice(0, 10)),
        surah_name: String(body.surah_name).trim(),
        surah_number: Number(body.surah_number || 78),
        ayah_start: Number(body.ayah_start || 1),
        ayah_end: Number(body.ayah_end || 30),
        juz_number: Number(body.juz_number || 30),
        setoran_type: (body.setoran_type || 'Ziyadah') as SetoranType,
        fluency_score: fluency,
        tajwid_score: tajwid,
        makhraj_score: makhraj,
        grade: evaluated.grade,
        teacher_notes: String(body.teacher_notes || '').trim(),
        is_juz_completed: Boolean(body.is_juz_completed),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };

      db.memorization_records.unshift(newRecord);
      const student = db.students.find((s) => s.id === newRecord.student_id);

      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'RECORD_SETORAN',
        module: 'tahfidz',
        target_id: newRecord.id,
        description: `Setoran ${newRecord.setoran_type} ${student?.full_name || ''}: ${newRecord.surah_name} (Juz ${newRecord.juz_number}) — Predikat ${newRecord.grade}.`,
      });
      saveDb(db);
      res.status(201).json({ record: newRecord });
    }
  );

  app.post(
    '/api/tahfidz/evaluations',
    requireAuth,
    requireModule('tahfidz'),
    (req: AuthenticatedRequest, res: Response) => {
      if (req.auth!.role === 'SANTRI' || req.auth!.role === 'WALI_SANTRI') {
        res
          .status(403)
          .json({ error: 'Hanya pengajar atau admin yang dapat mencatat evaluasi.' });
        return;
      }

      const body = req.body ?? {};
      if (!body.student_id || !body.juz_evaluated) {
        res.status(400).json({ error: 'Santri dan Juz yang diuji wajib diisi.' });
        return;
      }

      const db = getDb();
      const now = new Date().toISOString();
      const score = Number(body.total_score ?? 90);
      const evaluated = evaluateRecitationGrade(score, score, score);
      const passed = score >= 80 && Boolean(body.passed_internal_evaluation ?? true);

      const newEval = {
        id: `ev-${Date.now()}`,
        student_id: String(body.student_id),
        teacher_id: String(body.teacher_id || req.auth!.linkedTeacherId || 'tea-1'),
        evaluation_date: String(body.evaluation_date || now.slice(0, 10)),
        evaluation_type: (body.evaluation_type || 'Ujian Juz Internal') as
          | 'Evaluasi Bulanan'
          | 'Ujian Juz Internal'
          | 'Simulasi Pra-Madinah',
        juz_evaluated: Number(body.juz_evaluated),
        total_score: score,
        grade: evaluated.grade,
        passed_internal_evaluation: passed,
        evaluator_notes: String(body.evaluator_notes || '').trim(),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };

      db.evaluations.unshift(newEval);
      saveDb(db);
      res.status(201).json({ evaluation: newEval });
    }
  );

  // ============================================================================
  // 8. MADINAH 5 JUZ CERTIFICATION MANAGEMENT
  // ============================================================================

  app.put(
    '/api/certification/candidates/:id',
    requireAuth,
    requireModule('certification'),
    (req: AuthenticatedRequest, res: Response) => {
      if (req.auth!.role === 'SANTRI' || req.auth!.role === 'WALI_SANTRI') {
        res.status(403).json({ error: 'Akses pembaruan hanya untuk admin/pembimbing.' });
        return;
      }

      const { id } = req.params;
      const body = req.body ?? {};
      const db = getDb();
      const candidate = db.certification_candidates.find((c) => c.id === id);
      if (!candidate) {
        res.status(404).json({ error: 'Kandidat sertifikasi tidak ditemukan.' });
        return;
      }

      if (body.current_stage) {
        candidate.current_stage = body.current_stage as CertificationStage;
      }
      if (typeof body.internal_evaluation_passed === 'boolean') {
        candidate.internal_evaluation_passed = body.internal_evaluation_passed;
      }
      if (body.official_exam_status) {
        candidate.official_exam_status = body.official_exam_status;
      }
      if (typeof body.official_certificate_verified === 'boolean') {
        candidate.official_certificate_verified = body.official_certificate_verified;
      }
      if (typeof body.evaluation_notes === 'string') {
        candidate.evaluation_notes = body.evaluation_notes.trim();
      }
      candidate.updated_at = new Date().toISOString();

      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'UPDATE_MADINAH_CANDIDATE',
        module: 'certification',
        target_id: candidate.id,
        description: `Memperbarui tahapan kandidat ${candidate.candidate_code} ke "${candidate.current_stage}".`,
      });
      saveDb(db);
      res.json({ candidate });
    }
  );

  app.post(
    '/api/certification/documents',
    requireAuth,
    requireModule('certification'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body ?? {};
      if (!body.candidate_id || !body.document_title) {
        res.status(400).json({ error: 'Kandidat dan judul dokumen wajib diisi.' });
        return;
      }
      const db = getDb();
      const now = new Date().toISOString();
      const newDoc = {
        id: `doc-${Date.now()}`,
        candidate_id: String(body.candidate_id),
        document_type: body.document_type || 'Dokumen Administrasi Internal',
        document_title: String(body.document_title).trim(),
        file_reference: String(body.file_reference || 'BERKAS-TERUNGGAH.pdf').trim(),
        verification_status: (body.verification_status ||
          'Menunggu Verifikasi') as
          | 'Menunggu Verifikasi'
          | 'Terverifikasi'
          | 'Perlu Perbaikan',
        verified_by:
          body.verification_status === 'Terverifikasi'
            ? req.auth!.fullName
            : undefined,
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };
      db.certification_documents.unshift(newDoc);
      saveDb(db);
      res.status(201).json({ document: newDoc });
    }
  );

  // ============================================================================
  // 9. FINANCIAL MANAGEMENT: INVOICES, PAYMENTS & CASH LEDGER
  // ============================================================================

  app.post(
    '/api/finance/invoices',
    requireAuth,
    requireModule('finance'),
    (req: AuthenticatedRequest, res: Response) => {
      if (req.auth!.role === 'SANTRI' || req.auth!.role === 'WALI_SANTRI') {
        res.status(403).json({ error: 'Hanya bendahara/admin yang dapat membuat tagihan.' });
        return;
      }
      const body = req.body ?? {};
      if (!body.student_id || !body.title || !body.amount) {
        res.status(400).json({ error: 'Santri, judul tagihan, dan nominal wajib diisi.' });
        return;
      }
      const db = getDb();
      const now = new Date().toISOString();
      const invoice_number = `INV-2026-${String(db.invoices.length + 1101)}`;
      const newInvoice = {
        id: `inv-${Date.now()}`,
        invoice_number,
        student_id: String(body.student_id),
        invoice_type: body.invoice_type || 'SPP Bulanan',
        title: String(body.title).trim(),
        amount: Number(body.amount),
        due_date: String(body.due_date || '2026-12-10'),
        invoice_status: (body.invoice_status || 'Belum Dibayar') as InvoiceStatus,
        period_month: String(body.period_month || '2026-12'),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };
      db.invoices.unshift(newInvoice);
      saveDb(db);
      res.status(201).json({ invoice: newInvoice });
    }
  );

  app.put(
    '/api/finance/invoices/:id/status',
    requireAuth,
    requireModule('finance'),
    (req: AuthenticatedRequest, res: Response) => {
      if (req.auth!.role === 'SANTRI' || req.auth!.role === 'WALI_SANTRI') {
        res.status(403).json({ error: 'Hanya bendahara/admin yang dapat memverifikasi pembayaran.' });
        return;
      }
      const { id } = req.params;
      const { invoice_status, payment_method } = req.body ?? {};
      const db = getDb();
      const invoice = db.invoices.find((i) => i.id === id);
      if (!invoice) {
        res.status(404).json({ error: 'Tagihan tidak ditemukan.' });
        return;
      }
      const now = new Date().toISOString();
      invoice.invoice_status = (invoice_status || 'Lunas') as InvoiceStatus;
      invoice.updated_at = now;

      if (invoice.invoice_status === 'Lunas') {
        const trxNumber = `TRX-2026-${String(db.payments.length + 9001)}`;
        db.payments.unshift({
          id: `pay-${Date.now()}`,
          transaction_number: trxNumber,
          invoice_id: invoice.id,
          student_id: invoice.student_id,
          amount: invoice.amount,
          payment_date: now.slice(0, 10),
          payment_method: payment_method || 'Transfer Bank BSI',
          proof_reference: `VERIFIED-${trxNumber}`,
          verification_status: 'Lunas',
          verified_by: req.auth!.fullName,
          created_at: now,
          updated_at: now,
          status: 'active',
        });

        db.income.unshift({
          id: `inc-${Date.now()}`,
          reference_number: `KM-${trxNumber}`,
          category: 'Pembayaran Santri',
          title: `Pelunasan ${invoice.title}`,
          amount: invoice.amount,
          transaction_date: now.slice(0, 10),
          notes: `Otomatis tercatat dari verifikasi tagihan ${invoice.invoice_number}`,
          created_at: now,
          updated_at: now,
          status: 'active',
        });
      }

      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'VERIFY_INVOICE_PAYMENT',
        module: 'finance',
        target_id: invoice.id,
        description: `Verifikasi status tagihan ${invoice.invoice_number} menjadi ${invoice.invoice_status}.`,
      });
      saveDb(db);
      res.json({ invoice });
    }
  );

  app.post(
    '/api/finance/ledger',
    requireAuth,
    requireModule('finance'),
    (req: AuthenticatedRequest, res: Response) => {
      if (req.auth!.role === 'SANTRI' || req.auth!.role === 'WALI_SANTRI') {
        res.status(403).json({ error: 'Akses ditolak.' });
        return;
      }
      const body = req.body ?? {};
      const db = getDb();
      const now = new Date().toISOString();

      if (body.type === 'expense') {
        const exp = {
          id: `exp-${Date.now()}`,
          reference_number: `KK-2026-${String(db.expenses.length + 10)}`,
          category: body.category || 'Operasional Lembaga',
          title: String(body.title || 'Pengeluaran Operasional').trim(),
          amount: Number(body.amount || 0),
          transaction_date: String(body.transaction_date || now.slice(0, 10)),
          recipient: String(body.recipient || 'Internal Lembaga').trim(),
          notes: String(body.notes || '').trim(),
          created_at: now,
          updated_at: now,
          status: 'active' as const,
        };
        db.expenses.unshift(exp);
        saveDb(db);
        res.status(201).json({ expense: exp });
        return;
      }

      const inc = {
        id: `inc-${Date.now()}`,
        reference_number: `KM-2026-${String(db.income.length + 10)}`,
        category: body.category || 'Infak Pendidikan',
        title: String(body.title || 'Pemasukan Kas Lembaga').trim(),
        amount: Number(body.amount || 0),
        transaction_date: String(body.transaction_date || now.slice(0, 10)),
        notes: String(body.notes || '').trim(),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };
      db.income.unshift(inc);
      saveDb(db);
      res.status(201).json({ income: inc });
    }
  );

  // ============================================================================
  // 10. ANNOUNCEMENTS, CMS & INSTITUTION SETTINGS
  // ============================================================================

  app.post(
    '/api/announcements',
    requireAuth,
    requireModule('announcements'),
    (req: AuthenticatedRequest, res: Response) => {
      if (req.auth!.role === 'SANTRI' || req.auth!.role === 'WALI_SANTRI') {
        res.status(403).json({ error: 'Akses ditolak.' });
        return;
      }
      const body = req.body ?? {};
      if (!body.title || !body.content) {
        res.status(400).json({ error: 'Judul dan isi pengumuman wajib diisi.' });
        return;
      }
      const db = getDb();
      const now = new Date().toISOString();
      const newAnn = {
        id: `ann-${Date.now()}`,
        title: String(body.title).trim(),
        category: body.category || 'Pengumuman Umum',
        content: String(body.content).trim(),
        publish_date: String(body.publish_date || now.slice(0, 10)),
        target_roles: Array.isArray(body.target_roles)
          ? (body.target_roles as RoleCode[])
          : ([
              'SUPER_ADMIN',
              'KEPALA_LEMBAGA',
              'ADMIN_AKADEMIK',
              'PENGAJAR',
              'BENDAHARA',
              'SANTRI',
              'WALI_SANTRI',
            ] as RoleCode[]),
        is_pinned: Boolean(body.is_pinned),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };
      db.announcements.unshift(newAnn);
      saveDb(db);
      res.status(201).json({ announcement: newAnn });
    }
  );

  app.post(
    '/api/cms/articles',
    requireAuth,
    requireModule('cms'),
    (req: AuthenticatedRequest, res: Response) => {
      const body = req.body ?? {};
      if (!body.title || !body.content) {
        res.status(400).json({ error: 'Judul dan isi artikel wajib diisi.' });
        return;
      }
      const db = getDb();
      const now = new Date().toISOString();
      const slug = String(body.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const article = {
        id: `art-${Date.now()}`,
        slug,
        title: String(body.title).trim(),
        category: body.category || 'Kabar Lembaga',
        excerpt: String(
          body.excerpt || String(body.content).slice(0, 140)
        ).trim(),
        content: String(body.content).trim(),
        author_name: req.auth!.fullName,
        publish_date: now.slice(0, 10),
        image_url:
          body.image_url ||
          '/src/assets/images/gallery_tahfidz_class_1795914350757.jpg',
        read_time_minutes: Number(body.read_time_minutes || 4),
        created_at: now,
        updated_at: now,
        status: 'active' as const,
      };
      db.articles.unshift(article);
      saveDb(db);
      res.status(201).json({ article });
    }
  );

  app.put(
    '/api/settings/institution',
    requireAuth,
    (req: AuthenticatedRequest, res: Response) => {
      if (
        req.auth!.role !== 'SUPER_ADMIN' &&
        req.auth!.role !== 'ADMIN_AKADEMIK'
      ) {
        res.status(403).json({ error: 'Akses pengaturan lembaga ditolak.' });
        return;
      }
      const body = req.body ?? {};
      const db = getDb();
      const settings = db.institution_settings[0];
      Object.assign(settings, {
        institution_name: body.institution_name ?? settings.institution_name,
        tagline: body.tagline ?? settings.tagline,
        hero_headline: body.hero_headline ?? settings.hero_headline,
        hero_subheadline: body.hero_subheadline ?? settings.hero_subheadline,
        vision: body.vision ?? settings.vision,
        whatsapp_number: body.whatsapp_number ?? settings.whatsapp_number,
        email: body.email ?? settings.email,
        address: body.address ?? settings.address,
        legal_permit_number:
          body.legal_permit_number ?? settings.legal_permit_number,
        madinah_organizer_partner:
          body.madinah_organizer_partner ?? settings.madinah_organizer_partner,
        madinah_estimated_cost_note:
          body.madinah_estimated_cost_note ??
          settings.madinah_estimated_cost_note,
        updated_at: new Date().toISOString(),
      });

      appendActivityLog(db, {
        actor_user_id: req.auth!.userId,
        actor_name: req.auth!.fullName,
        actor_role: req.auth!.role,
        action: 'UPDATE_INSTITUTION_SETTINGS',
        module: 'settings',
        target_id: settings.id,
        description: 'Memperbarui konfigurasi profil lembaga & CMS.',
      });
      saveDb(db);
      res.json({ settings });
    }
  );

  // ============================================================================
  // 11. VITE DEV MIDDLEWARE / PRODUCTION STATIC ASSETS
  // ============================================================================

  const distPath = path.resolve(process.cwd(), 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TPQ Tahfidz Al Bayan server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
