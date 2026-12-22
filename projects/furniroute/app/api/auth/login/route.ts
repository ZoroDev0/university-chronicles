import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { sql } from '../../../../lib/db/neon';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { identifier, password, role } = body;

    let user;

    // Quick Role Evaluation Flow
    if (role && !password) {
      const roleUsers = await sql`
        SELECT id, name, username, email, password_hash, role, shop_id, phone, is_active
        FROM users
        WHERE role = ${role} AND is_active = true
        LIMIT 1;
      `;

      if (roleUsers && roleUsers.length > 0) {
        user = roleUsers[0];
      } else {
        return NextResponse.json({ error: 'Role user not found' }, { status: 404 });
      }
    } else {
      // Standard Credential Authentication Flow
      if (!identifier || !password) {
        return NextResponse.json(
          { error: 'Username/Email and Password are required.' },
          { status: 400 }
        );
      }

      const trimmed = identifier.trim().toLowerCase();

      const users = await sql`
        SELECT id, name, username, email, password_hash, role, shop_id, phone, is_active
        FROM users
        WHERE LOWER(username) = ${trimmed} OR LOWER(email) = ${trimmed}
        LIMIT 1;
      `;

      if (!users || users.length === 0) {
        return NextResponse.json(
          { error: 'Invalid credentials. Please verify your username/email and password.' },
          { status: 401 }
        );
      }

      user = users[0];

      if (!user.is_active) {
        return NextResponse.json(
          { error: 'This account has been deactivated. Please contact your administrator.' },
          { status: 403 }
        );
      }

      const isValid = await bcrypt.compare(password, user.password_hash);
      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid password. Please check your password.' },
          { status: 401 }
        );
      }
    }

    // Create session in Neon DB
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await sql`
      INSERT INTO sessions (id, user_id, token, expires_at)
      VALUES (${crypto.randomUUID()}, ${user.id}, ${sessionToken}, ${expiresAt.toISOString()});
    `;

    // Update last_login_at
    await sql`
      UPDATE users SET last_login_at = NOW() WHERE id = ${user.id};
    `;

    // Record audit log
    await sql`
      INSERT INTO audit_logs (id, user_name, user_role, actor_name, actor_role, action, entity, entity_id, metadata)
      VALUES (
        ${'aud_' + crypto.randomUUID().slice(0, 8)},
        ${user.name},
        ${user.role},
        ${user.name},
        ${user.role},
        'USER_LOGIN',
        'User',
        ${user.id},
        ${JSON.stringify({ ip: req.headers.get('x-forwarded-for') || '127.0.0.1' })}::jsonb
      );
    `;

    // Determine role-specific redirect URL
    let redirectUrl = '/app/dashboard';
    if (user.role === 'DRIVER') {
      redirectUrl = '/app/driver';
    } else if (user.role === 'SHOP_ADMIN' || user.role === 'SHOP_STAFF') {
      redirectUrl = '/app/shop';
    } else if (user.role === 'FINANCE') {
      redirectUrl = '/app/finance';
    } else {
      redirectUrl = '/app/dashboard';
    }

    // Set secure HTTP-only cookie
    const cookieStore = await cookies();
    cookieStore.set('furniroute_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });

    return NextResponse.json({
      success: true,
      redirectUrl,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        shopId: user.shop_id,
        phone: user.phone,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: error.message || 'An error occurred during authentication.' },
      { status: 500 }
    );
  }
}
