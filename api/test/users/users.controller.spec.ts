import { UsersController } from 'src/users/users.controller';
import { UsersService } from 'src/users/users.service';
import { FilesService } from 'src/files/files.service';

describe('UsersController.uploadAvatar', () => {
  let users: jest.Mocked<Pick<UsersService, 'setAvatar'>>;
  let files: jest.Mocked<Pick<FilesService, 'uploadAvatar'>>;
  let controller: UsersController;
  const upload = { mimetype: 'image/png', size: 10 } as Express.Multer.File;

  beforeEach(() => {
    users = { setAvatar: jest.fn().mockResolvedValue(undefined) };
    files = { uploadAvatar: jest.fn().mockResolvedValue('https://cdn/a.png') };
    controller = new UsersController(
      users as unknown as UsersService,
      files as unknown as FilesService,
    );
  });

  it('uploads for the signed-in user and stores the url on that same user', async () => {
    await expect(controller.uploadAvatar('u1', upload)).resolves.toEqual({
      avatar: 'https://cdn/a.png',
    });

    expect(files.uploadAvatar).toHaveBeenCalledWith('u1', upload);
    expect(users.setAvatar).toHaveBeenCalledWith('u1', 'https://cdn/a.png');
  });

  it('does not touch the user when the upload fails', async () => {
    files.uploadAvatar.mockRejectedValueOnce(new Error('rejected'));

    await expect(controller.uploadAvatar('u1', upload)).rejects.toThrow(
      'rejected',
    );
    expect(users.setAvatar).not.toHaveBeenCalled();
  });
});
