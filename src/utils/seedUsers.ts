import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';

export async function seedUsers(): Promise<void> {
  const userRepository = AppDataSource.getRepository(User);

  const seedAccounts: Array<{
    name: string;
    email: string;
    password: string;
    role: 'USER' | 'ADMIN';
    age: number;
  }> = [
    {
      name: 'System Admin',
      email: 'admin@local.test',
      password: 'AdminPassword123!',
      role: 'ADMIN',
      age: 25,
    },
    {
      name: 'Regular User',
      email: 'user@local.test',
      password: 'UserPassword123!',
      role: 'USER',
      age: 21,
    },
  ];

  for (const account of seedAccounts) {
    const existing = await userRepository.findOne({
      where: { email: account.email },
    });

    if (!existing) {
      const hashedPassword = await bcrypt.hash(account.password, 10);
      const newUser = userRepository.create({
        name: account.name,
        email: account.email,
        password: hashedPassword,
        role: account.role,
        age: account.age,
        isActive: true,
        isVerified: true,
        verificationToken: null,
        verificationTokenExpiry: null,
      });

      await userRepository.save(newUser);
      console.log(`[Seed] Created ${account.role} account: ${account.email}`);
    } else {
      let updated = false;
      if (existing.role !== account.role) {
        existing.role = account.role;
        updated = true;
      }
      if (!existing.isVerified) {
        existing.isVerified = true;
        updated = true;
      }
      if (!existing.isActive) {
        existing.isActive = true;
        updated = true;
      }

      if (updated) {
        await userRepository.save(existing);
        console.log(`[Seed] Updated ${account.email} -> role=${existing.role}, isVerified=${existing.isVerified}`);
      }
    }
  }
}