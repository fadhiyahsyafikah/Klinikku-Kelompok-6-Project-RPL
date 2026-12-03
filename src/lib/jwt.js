// Penandatanganan & verifikasi JWT (jose, kompatibel runtime edge untuk middleware).
import { SignJWT, jwtVerify } from 'jose';
function secretKey() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw new Error('JWT_SECRET belum diatur atau kurang dari 32 karakter. Periksa file .env');
  }
  return new TextEncoder().encode(s);
}
export async function signToken(p) {
  return new SignJWT({ username: p.username, role: p.role, name: p.name, doctorId: p.doctorId })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(p.userId)
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN || '8h')
    .sign(secretKey());
}
export async function verifyToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    if (!payload.sub) return null;
    return {
      userId: payload.sub,
      username: String(payload.username),
      role: payload.role,
      name: String(payload.name),
      doctorId: payload.doctorId ?? null,
    };
  } catch {
    return null;
  }
}
/** Hash tiruan untuk menyamakan waktu respons saat username tidak ditemukan. */
export const DUMMY_HASH = '$2a$12$JdVyuA.bheRh90.2PAIEv.jcOHodKUHR19PWtadyMAo4jfEKOD.P2';
