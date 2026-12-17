import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { UsersService } from 'src/users/users.service';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/auth/entities/role.entity';

describe('UsersService.setAvatar', () => {
  let repository: { update: jest.Mock };
  let service: UsersService;

  beforeEach(() => {
    repository = { update: jest.fn() };
    service = new UsersService(
      repository as unknown as Repository<User>,
      {} as Repository<Role>,
    );
  });

  it('writes only the avatar column of that user', async () => {
    repository.update.mockResolvedValue({ affected: 1 });

    await service.setAvatar('u1', 'https://cdn/a.png');

    expect(repository.update).toHaveBeenCalledWith('u1', {
      avatar: 'https://cdn/a.png',
    });
  });

  it('throws NotFound when the user does not exist', async () => {
    repository.update.mockResolvedValue({ affected: 0 });

    await expect(service.setAvatar('ghost', 'https://cdn/a.png')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
