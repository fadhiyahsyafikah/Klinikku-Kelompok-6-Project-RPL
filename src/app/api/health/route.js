import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
export async function GET() {
    try {
        await db.$queryRaw`SELECT 1`;
        return NextResponse.json({ success: true, data: { status: 'ok', db: 'up' } });
    } catch {
        return NextResponse.json(
        { success: false, error: { code: 'DB_UNAVAILABLE', message: 'Basis data tidak tersedia.' } },
        { status: 503 },
        );
    }
}
