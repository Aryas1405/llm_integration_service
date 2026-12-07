import { Inject, Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { DATABASE } from "src/database/database.provider";
import { Database } from "src/database/database.types";
import { users } from "src/database/schema";


@Injectable()
export class UsersRepository {
    constructor(
        @Inject(DATABASE)
        private readonly db:Database,
    ){}

async findByEmail(email: string) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    return user ?? null;
  }

  async findById(id: string) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return user ?? null;
  }

  async create(data: {
    email: string;
    passwordHash: string;
  }) {
    const [user] = await this.db
      .insert(users)
      .values({
        email: data.email,
        passwordHash: data.passwordHash,
        status: 'pending_verification',
      })
      .returning({
        id: users.id,
        email: users.email,
        status: users.status,
        createdAt: users.createdAt,
      });

    return user;
  }
}