import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Database } from 'src/database/database.types';
import { DATABASE } from 'src/database/database.provider';
import { authSessions } from '../../database/schema';
import { randomUUID } from 'node:crypto';
import { LoginDto } from './dto/login.dto';
import { and, eq, gt, isNull } from 'drizzle-orm';

export interface AccessTokenPayload {
    sub: string;
    sid: string;
}

@Injectable()
export class AuthService {
    constructor(
        @Inject(DATABASE)
        private readonly db: Database,
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) { }

    private readonly options: argon2.HashOptions = {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
    };

    async hash(password: string): Promise<string> {
        return argon2.hash(password, this.options);
    }

    async verify(
        passwordHash: string,
        password: string,
    ): Promise<boolean> {
        return argon2.verify(passwordHash, password);
    }

    async register(dto: CreateUserDto) {
        const email = dto.email.trim().toLowerCase();

        // Hash before database access.
        const passwordHash = await this.hash(
            dto.password,
        );

        try {
            const user = await this.usersService.createUser({
                email,
                passwordHash,
            });

            return {
                message: 'Registration successful. Verify your email to activate your account.',
                user: {
                    id: user.id,
                    email: user.email,
                    status: user.status,
                    createdAt: user.createdAt,
                },
            };
        } catch (error: any) {
            const pgErrorCode = error?.cause?.code ?? error?.code;

            if (pgErrorCode === '23505') {
                throw new ConflictException(
                    'An account with this email already exists.',
                );
            }

            throw error;
        }
    }

    async login(dto: LoginDto) {
        const email = dto.email.trim().toLowerCase();

        const user = await this.usersService.findByEmail(email);

        // Same response for invalid email and password.
        if (!user) {
            throw new UnauthorizedException('Invalid email or password');
        }

        const isPasswordValid = await this.verify(
            user.passwordHash,
            dto.password,
        );

        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid email or password');
        }

        if (
            user.status !== 'active' ||
            !user.emailVerifiedAt
        ) {
            throw new UnauthorizedException(
                'Account is not active. Please verify your email.',
            );
        }

        const session = await this.createSession(user.id);

        const accessToken = await this.generateAccessToken({
            sub: user.id,
            sid: session.id,
        });

        return {
            accessToken,
            tokenType: 'Bearer',
            expiresIn: 900,
            user: {
                id: user.id,
                email: user.email,
            },
        };
    }

    async generateAccessToken(
        payload: AccessTokenPayload,
    ): Promise<string> {
        return this.jwtService.signAsync(payload, {
            secret: this.configService.getOrThrow<string>(
                'JWT_ACCESS_SECRET',
            ),
            expiresIn: 900,
            algorithm: 'HS256',
            issuer: 'llm-integration-service',
            audience: 'llm-integration-api',
        });
    }

    async createSession(userId: string) {
        const expiresAt = new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000,
        );

        const [session] = await this.db
            .insert(authSessions)
            .values({
                id: randomUUID(),
                userId,
                expiresAt,
            })
            .returning({
                id: authSessions.id,
                userId: authSessions.userId,
                expiresAt: authSessions.expiresAt,
            });

        return session;
    }

    async isActive(sessionId: string, userId: string) {
        const [session] = await this.db
            .select({
                id: authSessions.id,
            })
            .from(authSessions)
            .where(
                and(
                    eq(authSessions.id, sessionId),
                    eq(authSessions.userId, userId),
                    isNull(authSessions.revokedAt),
                    gt(authSessions.expiresAt, new Date()),
                ),
            )
            .limit(1);

        return Boolean(session);
    }

    async revokeAllSessions(userId: string): Promise<void> {
        await this.db
            .update(authSessions)
            .set({
                revokedAt: new Date(),
            })
            .where(
                and(
                    eq(authSessions.userId, userId),
                    isNull(authSessions.revokedAt),
                ),
            );
    }

    async revokeSession(
        sessionId: string,
        userId: string,
    ): Promise<void> {
        await this.db
            .update(authSessions)
            .set({
                revokedAt: new Date(),
            })
            .where(
                and(
                    eq(authSessions.id, sessionId),
                    eq(authSessions.userId, userId),
                    isNull(authSessions.revokedAt),
                ),
            );
    }

    async getActiveSessions(userId: string) {
        const now = new Date();

        return this.db
            .select({
                id: authSessions.id,
                createdAt: authSessions.createdAt,
                lastUsedAt: authSessions.lastUsedAt,
                expiresAt: authSessions.expiresAt,
            })
            .from(authSessions)
            .where(
                and(
                    eq(authSessions.userId, userId),
                    isNull(authSessions.revokedAt),
                    gt(authSessions.expiresAt, now),
                ),
            )
            .orderBy(authSessions.createdAt);
    }
    async logout(
        sessionId: string,
        userId: string,
    ) {
        await this.revokeSession(
            sessionId,
            userId,
        );

        return {
            success: true,
            message: 'Logged out successfully.',
        };
    }

    async logoutAll(userId: string) {
        await this.revokeAllSessions(userId);

        return {
            success: true,
            message: 'All sessions have been revoked.',
        };
    }

}