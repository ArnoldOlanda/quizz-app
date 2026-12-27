import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { buildAppLink } from '../app-link';
import { SocialProvider } from '../enums/socialProvider.enum';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Repository } from 'typeorm';
import { Response } from 'express';
import { Queue } from 'bullmq';

import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';
import { encryptText, verifyEncryptedText } from 'src/utils';
import { JwtPayload } from '../interfaces';
import { User } from 'src/users/entities/user.entity';
import { EmailVerificationService } from './emailVerification.service';
import { PasswordResetTokenService } from './passwordResetToken.service';
import { GoogleIdTokenService } from './google-id-token.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectQueue('email')
    private readonly emailQueue: Queue,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetTokenService: PasswordResetTokenService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private readonly googleIdTokenService: GoogleIdTokenService,
  ) {}

  async login(res: Response, data: LoginDto) {
    try {
      const user = await this.userRepository.findOneBy({
        email: data.email,
      });
      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (!user.isActive) {
        throw new UnauthorizedException('User account is not active');
      }

      const checkPassword = verifyEncryptedText(data.password, user.password);
      if (!checkPassword) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const payload: JwtPayload = {
        id: user.id,
        name: user.name,
        email: user.email,
      };

      const token = this.generateToken(payload);
      const refreshToken = await this.generateRefreshToken(payload);

      // Set refresh token cookie http-only
      res.cookie('refresh_token', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'none',
        maxAge: 1000 * 60 * 60 * 24 * 7,
      });

      return res.status(HttpStatus.OK).json({
        success: true,
        data: {
          user,
          token,
        },
      });
    } catch (error) {
      this.logger.error('Error during login', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException('Error during login');
    }
  }

  async register(registerDto: RegisterDto) {
    try {
      const { name, email, password } = registerDto;

      // Verificar si el usuario ya existe
      const existingUser = await this.userRepository.findOneBy({ email });
      if (existingUser) {
        throw new ConflictException('El usuario ya está registrado');
      }

      // Crear usuario inactivo
      const encryptedPassword = encryptText(password);
      const user = this.userRepository.create({
        email,
        password: encryptedPassword,
        name,
      });
      await this.userRepository.save(user);

      // Generar token de activación
      const token = crypto.randomUUID();

      await this.emailVerificationService.create({ user, token });

      const activationUrl = this.generateActivationUrl(token);

      await this.emailVerificationService.queueEmailVerification(user, activationUrl);

      return {
        message:
          'Usuario registrado exitosamente. Revisa tu correo para activar tu cuenta.',
        user,
      };
    } catch (error) {
      this.logger.error('Error al registrar usuario', error);
      if(error instanceof HttpException){
        throw error;
      }
      throw new InternalServerErrorException('Error al registrar usuario');
    }
  }

  async googleSignIn(idToken: string, res: Response) {
    const profile = await this.googleIdTokenService.verify(idToken);

    if (!profile.emailVerified) {
      throw new UnauthorizedException('Google account email is not verified');
    }

    try {
      let user = await this.userRepository.findOneBy({ email: profile.email });

      if (!user) {
        user = this.userRepository.create({
          name: profile.name || profile.email.split('@')[0],
          email: profile.email,
          avatar: profile.picture ?? null,
          password: '',
          isActive: true,
          isSocialLogin: true,
          socialProvider: SocialProvider.GOOGLE,
        });
      } else {
        if (!user.isActive) {
          // The sign-up never proved the email: whoever typed it also chose
          // the password. Google just proved the email, so drop that password.
          user.isActive = true;
          user.password = '';
          user.isSocialLogin = true;
        }
        user.socialProvider = SocialProvider.GOOGLE;
        if (!user.avatar && profile.picture) {
          user.avatar = profile.picture;
        }
      }

      const saved = await this.userRepository.save(user);

      const payload: JwtPayload = {
        id: saved.id,
        name: saved.name,
        email: saved.email,
      };
      const token = this.generateToken(payload);
      const refreshToken = await this.generateRefreshToken(payload);

      res.cookie('refresh_token', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'none',
        maxAge: 1000 * 60 * 60 * 24 * 7,
      });

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password, ...safeUser } = saved;

      return res.status(HttpStatus.OK).json({
        success: true,
        data: { user: safeUser, token },
      });
    } catch (error) {
      this.logger.error('Error during Google sign in', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException('Error during Google sign in');
    }
  }

  async activateAccount(token: string) {
    try {
      const emailVerification =
        await this.emailVerificationService.findAndValidateToken(token);

      if (!emailVerification) {
        throw new BadRequestException('Token de activación expirado o inválido');
      }

      emailVerification.user.isActive = true;

      await this.userRepository.save(emailVerification.user);

      await this.emailVerificationService.markAsUsed(emailVerification.id);

      return emailVerification.user;
    } catch (error) {
      if(error instanceof HttpException){
        throw error;
      }
      this.logger.error('Error al activar la cuenta', error);
      throw new InternalServerErrorException('Error al activar la cuenta');
    }
  }

  async resendEmailVerification(email: string) {
    try {
      const user = await this.userRepository.findOneBy({ email });
      
      if(!user){
        throw new NotFoundException(`User with email ${email} not found`);
      }

      if(user.isActive){
        throw new BadRequestException('User account is already active');
      }

      // Invalidar tokens anteriores
      await this.emailVerificationService.invalidatePreviousVerificationTokens(user.id);

      const token = crypto.randomUUID();
      
      await this.emailVerificationService.create({ user, token });

      const activationUrl = this.generateActivationUrl(token);

      await this.emailVerificationService.queueEmailVerification(user, activationUrl);

      return {
        message: 'Correo de verificación reenviado exitosamente',
      }

    }  catch (error) {
      if(error instanceof HttpException){
        throw error;
      }
      this.logger.error('Error al reenviar el correo de verificación', error);
      throw new InternalServerErrorException('Error al reenviar el correo de verificación');
    }
  }

  async refreshToken(refresh_token: string) {
    try {
      const refreshSecret = this.configService.get<string>(
        'REFRESH_TOKEN_SECRET',
      );
      const data = await this.jwtService.verifyAsync(refresh_token, {
        secret: refreshSecret,
      });
      this.logger.log('Refresh token verificado');

      const { exp, iat, ...payload } = data;
      const newAccessToken = await this.jwtService.signAsync(payload);

      return { token: newAccessToken };
    } catch (error) {
      this.logger.error('Error al verificar el token', error);
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private generateRefreshToken(payload: any) {
    const refreshSecret = this.configService.get<string>(
      'REFRESH_TOKEN_SECRET',
    );
    return this.jwtService.signAsync(payload, {
      secret: refreshSecret,
      expiresIn: '7d',
    });
  }

  async forgotPassword(email: string) {
    try {
      const user = await this.userRepository.findOneBy({ email });
      if (!user) {
        throw new NotFoundException('The user does not exist');
      }

      // si es login con redes sociales no se puede cambiar la contraseña
      if (user.isSocialLogin) {
        throw new BadRequestException(
          'This user is connected with a social provider, this action is not allowed',
        );
      }

      await this.passwordResetTokenService.forgotPassword(user);

      return {
        message: 'Se ha enviado un correo con las instrucciones para restablecer tu contraseña',
      };
    } catch (error) {
      this.logger.error('Error al enviar el correo de recuperación', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Error al enviar el correo de recuperación',
      );
    }
  }

  /**
   * Valida un token de reseteo de contraseña
   */
  validateResetToken(token: string) {
    try {
      return this.passwordResetTokenService.findTokenAndValidate(token);
    } catch (error) {
      this.logger.error(error);
      throw error;
    }
  }

  async resetPassword(token: string, password: string) {
    try {      

      // Actualizar la contraseña del usuario
      const user = await this.passwordResetTokenService.resetPassword(token);

      user.password = encryptText(password);
      await this.userRepository.update(user.id, user);

      return {
        message: 'Contraseña restablecida exitosamente',
        user,
      };
    } catch (error) {
      this.logger.error('Error al restablecer la contraseña', error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Error al restablecer la contraseña',
      );
    }
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    // Verificar que no sea usuario de redes sociales
    if (user.isSocialLogin) {
      throw new BadRequestException(
        'Los usuarios de redes sociales no pueden cambiar la contraseña',
      );
    }

    // Verificar contraseña actual
    const isCurrentPasswordValid = verifyEncryptedText(
      currentPassword,
      user.password,
    );
    if (!isCurrentPasswordValid) {
      throw new BadRequestException('La contraseña actual es incorrecta');
    }

    // Verificar que la nueva contraseña sea diferente
    const isSamePassword = verifyEncryptedText(newPassword, user.password);
    if (isSamePassword) {
      throw new BadRequestException(
        'La nueva contraseña debe ser diferente a la actual',
      );
    }

    // Actualizar contraseña
    user.password = encryptText(newPassword);
    return this.userRepository.update(user.id, user);
  }

  private generateToken(payload: { id: string }) {
    return this.jwtService.sign(payload);
  }

  private generateActivationUrl(token: string) {
    return buildAppLink(
      this.configService.get<string>('APP_LINK_BASE') as string,
      'activate',
      token,
    );
  }
}
