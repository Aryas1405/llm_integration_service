import { Injectable } from '@nestjs/common';

import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
  ) {}

  async findByEmail(email: string) {
    const normalizedEmail = email.trim().toLowerCase();

    return this.usersRepository.findByEmail(normalizedEmail);
  }

  async findById(id: string) {
    return this.usersRepository.findById(id);
  }

  async createUser(data: {
    email: string;
    passwordHash: string;
  }) {
    const normalizedEmail = data.email.trim().toLowerCase();

    return this.usersRepository.create({
      email: normalizedEmail,
      passwordHash: data.passwordHash,
    });
  }
}