import * as bcrypt from 'bcrypt';

export const encryptText = (text: string, salto = 10) => {
  const salt = bcrypt.genSaltSync(salto);
  const hash = bcrypt.hashSync(text, salt);

  return hash;
};

export const verifyEncryptedText = (text: string, hash: string) => {
  return bcrypt.compareSync(text, hash);
};

/**
 * Genera un código de sala aleatorio de 8 dígitos
 * El código contiene letras mayúsculas (A-Z) y números (0-9)
 * @returns {string} Código de sala de 8 caracteres (ej: "A3B7K9M2")
 */
export const generateRoomCode = (): string => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let roomCode = '';

  for (let i = 0; i < 8; i++) {
    const randomIndex = Math.floor(Math.random() * characters.length);
    roomCode += characters[randomIndex];
  }

  return roomCode;
};