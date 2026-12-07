import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { ConfigService } from '@nestjs/config';

import { AuthService } from './auth.service';

export interface AuthenticatedUser {
  id: string;
  sessionId: string;
}

interface JwtPayload {
  sub: string;
  sid: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

      ignoreExpiration: false,

      secretOrKey: config.getOrThrow<string>(
        'JWT_ACCESS_SECRET',
      ),

      algorithms: ['HS256'],

      issuer: 'llm-integration-service',

      audience: 'llm-integration-api',
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (!payload.sub || !payload.sid) {
      throw new UnauthorizedException('Invalid access token');
    }

    const isSessionActive = await this.authService.isActive(
      payload.sid,
      payload.sub,
    );

    if (!isSessionActive) {
      throw new UnauthorizedException('Session expired or revoked');
    }

    return {
      id: payload.sub,
      sessionId: payload.sid,
    };
  }
}