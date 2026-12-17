import 'reflect-metadata';
import { SeedService } from '../../src/seed/seed.service';
import { SeedModule } from '../../src/seed/seed.module';

function makeService(existingAdminRole: unknown = null) {
  const roleRepository = {
    findOne: jest.fn().mockResolvedValue(existingAdminRole),
    create: jest.fn((items: unknown[]) => items),
    save: jest.fn().mockResolvedValue(undefined),
  };
  const permissionRepository = {
    create: jest.fn((items: unknown[]) => items),
    save: jest.fn().mockResolvedValue(undefined),
  };
  const userRepository = {
    create: jest.fn((item: unknown) => item),
    save: jest.fn().mockResolvedValue(undefined),
  };
  const service = new SeedService(
    userRepository as never,
    roleRepository as never,
    permissionRepository as never,
  );
  return { service, userRepository };
}

describe('SeedService', () => {
  const credentials = {
    email: 'owner@example.com',
    password: 'correct-horse-battery',
  };

  it('creates the admin with the given email and a hashed, non-default password', async () => {
    const { service, userRepository } = makeService();

    await service.seedDataBase(credentials);

    const created = userRepository.create.mock.calls[0][0] as {
      email: string;
      password: string;
    };
    expect(created.email).toBe('owner@example.com');
    expect(created.password).not.toBe(credentials.password);
    expect(created.password).not.toBe('password');
    expect(created.password).toMatch(/^\$2[aby]\$/);
  });

  it('does nothing when the database is already seeded', async () => {
    const { service, userRepository } = makeService({ name: 'admin' });

    const result = await service.seedDataBase(credentials);

    expect(result).toEqual({ message: 'Database already seeded' });
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('reports whether the database is already seeded', async () => {
    expect(await makeService().service.isSeeded()).toBe(false);
    expect(await makeService({ name: 'admin' }).service.isSeeded()).toBe(true);
  });

  it('is not reachable over HTTP', () => {
    expect(Reflect.getMetadata('controllers', SeedModule)).toBeUndefined();
  });
});
