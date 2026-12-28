const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const prisma = require('../config/prisma');
const crypto = require('crypto');
const { validateNIK, validateNIB, validateNPWP } = require('../utils/kyc.validator');
const { verifySocialToken, SocialError } = require('../services/socialIdentity.service');
const { kirimSelamatDatang } = require('../utils/welcomeEmail');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, nama: user.nama },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// POST /api/auth/register
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMsg = errors.array()[0].msg;
    return res.status(422).json({ success: false, message: errorMsg, errors: errors.array() });
  }

  const {
    nama, email, password, role, nikKtp,
    namaPerusahaan, nib, npwpPerusahaan, penanggungJawab, alamatKantor, noTelpKantor
  } = req.body;
  const normalizedEmail = email ? email.trim().toLowerCase() : '';
  const assignedRole = role || 'pengunjung';

  // 1. Validasi Wajib NIK KTP 16 digit (Anti-Calo & Anti-Akun Ganda)
  let cleanNik = null;
  if (nikKtp || assignedRole === 'pengunjung' || assignedRole === 'organizer') {
    if (!nikKtp) {
      return res.status(422).json({
        success: false,
        message: 'NIK KTP 16 digit wajib diisi untuk verifikasi identitas resmi.',
      });
    }
    const nikCheck = validateNIK(nikKtp);
    if (!nikCheck.valid) {
      return res.status(422).json({ success: false, message: nikCheck.message });
    }
    cleanNik = nikKtp.trim();

    // Check duplicate NIK across all accounts
    const existingNik = await prisma.user.findUnique({ where: { nikKtp: cleanNik } });
    if (existingNik) {
      return res.status(409).json({
        success: false,
        message: 'NIK KTP sudah terdaftar pada akun lain. Satu NIK hanya berlaku untuk satu akun SynapseTick.',
      });
    }
  }

  // 2. Validasi Data Perusahaan jika mendaftar sebagai Organizer
  let cleanNib = null;
  let cleanNpwp = null;
  if (assignedRole === 'organizer' && (namaPerusahaan || nib || npwpPerusahaan)) {
    if (nib) {
      const nibCheck = validateNIB(nib);
      if (!nibCheck.valid) {
        return res.status(422).json({ success: false, message: nibCheck.message });
      }
      cleanNib = nibCheck.cleanValue || nib.trim();

      const existingNib = await prisma.organizerProfile.findUnique({ where: { nib: cleanNib } });
      if (existingNib) {
        return res.status(409).json({ success: false, message: 'Nomor Induk Berusaha (NIB) sudah terdaftar pada akun organizer lain.' });
      }
    }

    if (npwpPerusahaan) {
      const npwpCheck = validateNPWP(npwpPerusahaan);
      if (!npwpCheck.valid) {
        return res.status(422).json({ success: false, message: npwpCheck.message });
      }
      cleanNpwp = npwpCheck.cleanValue || npwpPerusahaan.trim();

      const existingNpwp = await prisma.organizerProfile.findUnique({ where: { npwpPerusahaan: cleanNpwp } });
      if (existingNpwp) {
        return res.status(409).json({ success: false, message: 'NPWP Perusahaan sudah terdaftar pada akun organizer lain.' });
      }
    }
  }

  try {
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        nama: nama.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: assignedRole,
        nikKtp: cleanNik,
        isKycVerified: cleanNik ? true : false,
        kycVerifiedAt: cleanNik ? new Date() : null,
      },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        nikKtp: true,
        isKycVerified: true,
        createdAt: true,
      },
    });

    // Auto-create wallet for pengunjung & vendor
    let wallet = null;
    if (['pengunjung', 'vendor'].includes(user.role)) {
      wallet = await prisma.wallet.create({
        data: { userId: user.id, saldo: 0 },
        select: { id: true, saldo: true, nfcUid: true },
      });
    }

    // Auto-create subscription (Free Tier) & company profile for organizer
    let organizerProfile = null;
    let subscription = null;
    if (user.role === 'organizer') {
      subscription = await prisma.subscription.create({
        data: {
          userId: user.id,
          tier: 'free',
          activeEventLimit: 2,
          serviceFeePercent: 5.0,
        },
      });

      if (namaPerusahaan && cleanNib && cleanNpwp) {
        organizerProfile = await prisma.organizerProfile.create({
          data: {
            userId: user.id,
            namaPerusahaan: namaPerusahaan.trim(),
            nib: cleanNib,
            npwpPerusahaan: cleanNpwp,
            penanggungJawab: penanggungJawab ? penanggungJawab.trim() : user.nama,
            alamatKantor: alamatKantor ? alamatKantor.trim() : null,
            noTelpKantor: noTelpKantor ? noTelpKantor.trim() : null,
            kycStatus: 'verified',
            verifiedAt: new Date(),
          },
        });
      }
    }

    kirimSelamatDatang(user); // tidak ditunggu, supaya pendaftaran tetap cepat

    const token = generateToken(user);
    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil!',
      data: {
        user: { ...user, wallet, organizerProfile, subscription },
        token,
        requiresNikCompletion: false, // Manual register always completes NIK upfront
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server saat registrasi.' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMsg = errors.array()[0].msg;
    return res.status(422).json({ success: false, message: errorMsg, errors: errors.array() });
  }

  const { email, password } = req.body;
  const normalizedEmail = email ? email.trim().toLowerCase() : '';

  try {
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        wallet: { select: { id: true, saldo: true, nfcUid: true } },
        organizerProfile: true,
        subscription: true,
      },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const token = generateToken(user);
    const { password: _, ...userWithoutPassword } = user;

    // NIK completion check (pengunjung only)
    const requiresNikCompletion = user.role === 'pengunjung' && !user.nikKtp;

    // Include organizer KYC status for dashboard banner (never blocks login)
    const organizerKycStatus = user.role === 'organizer'
      ? (user.organizerProfile?.kycStatus ?? 'unverified')
      : null;

    return res.json({
      success: true,
      message: 'Login berhasil!',
      data: {
        user: userWithoutPassword,
        token,
        requiresNikCompletion,
        organizerKycStatus,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server saat login.' });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        noHp: true,
        nikKtp: true,
        isKycVerified: true,
        kycVerifiedAt: true,
        createdAt: true,
        wallet: { select: { id: true, saldo: true, nfcUid: true } },
        organizerProfile: true,
        subscription: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }
    return res.json({ success: true, data: user });
  } catch (error) {
    console.error('GetMe error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// PUT /api/auth/kyc-ktp — Pengunjung submit/update NIK KTP
const submitKycKtp = async (req, res) => {
  const { nikKtp, ktpPhotoUrl } = req.body;
  const userId = req.user.id;

  const nikCheck = validateNIK(nikKtp);
  if (!nikCheck.valid) {
    return res.status(400).json({ success: false, message: nikCheck.message });
  }

  try {
    const cleanNik = nikKtp.trim();
    const existing = await prisma.user.findFirst({
      where: { nikKtp: cleanNik, NOT: { id: userId } },
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'NIK KTP sudah terdaftar pada akun lain.' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        nikKtp: cleanNik,
        ktpPhotoUrl: ktpPhotoUrl || null,
        isKycVerified: true,
        kycVerifiedAt: new Date(),
      },
      select: {
        id: true,
        nama: true,
        email: true,
        nikKtp: true,
        isKycVerified: true,
        kycVerifiedAt: true,
      },
    });

    return res.json({
      success: true,
      message: 'Verifikasi NIK KTP berhasil!',
      data: updatedUser,
    });
  } catch (error) {
    console.error('SubmitKycKtp error:', error);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui data KYC KTP.' });
  }
};

// POST /api/auth/organizer-kyc — Organizer submit NIB & NPWP legalities
const submitOrganizerKyc = async (req, res) => {
  const {
    namaPerusahaan,
    nib,
    npwpPerusahaan,
    dokumenLegalitasUrl,
    alamatKantor,
    penanggungJawab,
    noTelpKantor,
  } = req.body;

  const userId = req.user.id;

  if (!namaPerusahaan || !nib || !npwpPerusahaan) {
    return res.status(400).json({
      success: false,
      message: 'Nama Perusahaan, NIB, dan NPWP wajib diisi.',
    });
  }

  const nibCheck = validateNIB(nib);
  if (!nibCheck.valid) {
    return res.status(400).json({ success: false, message: nibCheck.message });
  }

  const npwpCheck = validateNPWP(npwpPerusahaan);
  if (!npwpCheck.valid) {
    return res.status(400).json({ success: false, message: npwpCheck.message });
  }

  try {
    const profile = await prisma.organizerProfile.upsert({
      where: { userId },
      update: {
        namaPerusahaan: namaPerusahaan.trim(),
        nib: nibCheck.cleanValue,
        npwpPerusahaan: npwpCheck.cleanValue,
        dokumenLegalitasUrl: dokumenLegalitasUrl || null,
        alamatKantor: alamatKantor || null,
        penanggungJawab: penanggungJawab || null,
        noTelpKantor: noTelpKantor || null,
        kycStatus: 'pending',
        rejectionReason: null,
      },
      create: {
        userId,
        namaPerusahaan: namaPerusahaan.trim(),
        nib: nibCheck.cleanValue,
        npwpPerusahaan: npwpCheck.cleanValue,
        dokumenLegalitasUrl: dokumenLegalitasUrl || null,
        alamatKantor: alamatKantor || null,
        penanggungJawab: penanggungJawab || null,
        noTelpKantor: noTelpKantor || null,
        kycStatus: 'pending',
      },
    });

    return res.json({
      success: true,
      message: 'Pengajuan legalitas perusahaan berhasil dikirim! Menunggu verifikasi Super Admin.',
      data: profile,
    });
  } catch (error) {
    console.error('SubmitOrganizerKyc error:', error);
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'NIB atau NPWP Perusahaan sudah terdaftar.' });
    }
    return res.status(500).json({ success: false, message: 'Gagal mengajukan verifikasi legalitas.' });
  }
};

// GET /api/auth/organizer-kyc
const getOrganizerKyc = async (req, res) => {
  try {
    const profile = await prisma.organizerProfile.findUnique({
      where: { userId: req.user.id },
    });

    return res.json({
      success: true,
      data: profile || { kycStatus: 'unverified' },
    });
  } catch (error) {
    console.error('GetOrganizerKyc error:', error);
    return res.status(500).json({ success: false, message: 'Gagal mengambil status KYC.' });
  }
};

// PUT /api/auth/profile
const updateProfile = async (req, res) => {
  const { nama, noHp } = req.body;
  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(nama && { nama: nama.trim() }),
        ...(noHp && { noHp: noHp.trim() }),
      },
      select: { id: true, nama: true, email: true, role: true, noHp: true },
    });
    return res.json({ success: true, message: 'Profil berhasil diperbarui.', data: user });
  } catch (error) {
    console.error('UpdateProfile error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
  }
};

// POST /api/auth/social-login
const socialLogin = async (req, res) => {
  const { provider, token: providerToken } = req.body;

  try {
    const identity = await verifySocialToken(provider, providerToken);
    const normalizedEmail = identity.email.trim().toLowerCase();

    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        wallet: { select: { id: true, saldo: true, nfcUid: true } },
        organizerProfile: true,
        subscription: true,
      },
    });

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const hashedPassword = await bcrypt.hash(randomPassword, 12);

      const avatar = identity.avatar && identity.avatar.length <= 500 ? identity.avatar : null;
      user = await prisma.user.create({
        data: {
          nama: (identity.nama || normalizedEmail.split('@')[0]).slice(0, 100),
          email: normalizedEmail,
          password: hashedPassword,
          role: 'pengunjung',
          provider: provider,
          avatarUrl: avatar,
          isKycVerified: false,
        },
        include: {
          wallet: { select: { id: true, saldo: true, nfcUid: true } },
          organizerProfile: true,
          subscription: true,
        },
      });

      // Auto-create wallet for new social login user
      if (!user.wallet) {
        await prisma.wallet.create({
          data: { userId: user.id, saldo: 0 },
        });
      }

      kirimSelamatDatang(user);
    }

    const { password: _, ...userWithoutPassword } = user;
    const token = generateToken(user);

    const requiresNikCompletion = user.role === 'pengunjung' && !user.nikKtp;

    return res.json({
      success: true,
      message: isNewUser ? 'Akun baru berhasil dibuat via social login.' : 'Login sosial berhasil.',
      data: {
        user: userWithoutPassword,
        token,
        requiresNikCompletion,
        organizerKycStatus: user.role === 'organizer' ? (user.organizerProfile?.kycStatus ?? 'unverified') : null,
      },
    });
  } catch (error) {
    if (error instanceof SocialError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error('SocialLogin error:', error);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan server saat social login.' });
  }
};

module.exports = {
  register,
  login,
  getMe,
  submitKycKtp,
  submitOrganizerKyc,
  getOrganizerKyc,
  updateProfile,
  socialLogin,
};
