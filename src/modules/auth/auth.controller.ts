import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Post,
} from '@nestjs/common';

import { AuthService } from './auth.service';

import { CreateUserDto } from '../users/dto/create-user.dto';
import { LoginDto } from './dto/login.dto';

import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

import { AuthenticatedUser } from './jwt.strategy';

@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
    ) { }

    @Public()
    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    async register(
        @Body() dto: CreateUserDto,
    ) {
        return this.authService.register(dto);
    }

    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(
        @Body() dto: LoginDto,
    ) {
        return this.authService.login(dto);
    }

    @Get('me')
    @HttpCode(HttpStatus.OK)
    async me(
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return {
            id: user.id,
        };
    }

    @Post('logout')
    @HttpCode(HttpStatus.OK)
    async logout(
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.authService.logout(
            user.sessionId,
            user.id,
        );
    }

    @Post('logout-all')
    @HttpCode(HttpStatus.OK)
    async logoutAll(
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.authService.logoutAll(user.id);
    }

    @Get('sessions')
    async getSessions(
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.authService.getActiveSessions(user.id);
    }

    @Delete('sessions/:sessionId')
    @HttpCode(HttpStatus.OK)
    async revokeSession(
        @Param('sessionId') sessionId: string,
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.authService.revokeSession(
            sessionId,
            user.id,
        );
    }
}