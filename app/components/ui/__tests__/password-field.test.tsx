import { fireEvent, render, screen } from '@testing-library/react-native';

import { PasswordField } from '../password-field';

describe('PasswordField', () => {
  it('keeps the password hidden and names the reveal control', () => {
    render(
      <PasswordField
        testID="password"
        value="secret"
        onChangeText={jest.fn()}
      />
    );

    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Mostrar contraseña' })
    ).toBeTruthy();
    expect(screen.queryByText('Mostrar')).toBeNull();
  });

  it('reveals the password and renames the control when it is pressed', () => {
    render(<PasswordField value="secret" onChangeText={jest.fn()} />);

    fireEvent.press(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(false);
    expect(
      screen.getByRole('button', { name: 'Ocultar contraseña' })
    ).toBeTruthy();
    expect(screen.queryByText('Ocultar')).toBeNull();
  });

  it('shows the validation message under the field', () => {
    render(
      <PasswordField error="La contraseña debe tener al menos 6 caracteres" />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La contraseña debe tener al menos 6 caracteres'
    );
  });
});
