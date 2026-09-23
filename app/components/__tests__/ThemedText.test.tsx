import { render } from '@testing-library/react-native';

import { ThemedText } from '../themed-text';

describe('ThemedText', () => {
  it('renders its text content', () => {
    const { getByText } = render(<ThemedText>Hello</ThemedText>);
    expect(getByText('Hello')).toBeTruthy();
  });

  it('forwards the testID prop', () => {
    const { getByTestId } = render(<ThemedText testID="smoke">Hi</ThemedText>);
    expect(getByTestId('smoke')).toBeTruthy();
  });
});
