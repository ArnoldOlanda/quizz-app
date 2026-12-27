import { usePendingJoinStore } from '../pending-join.store';

/**
 * The store carries a room code from the https join link to the home screen,
 * across the login screen when the person is not signed in yet.
 */
describe('usePendingJoinStore', () => {
  beforeEach(() => {
    usePendingJoinStore.setState({ code: null });
  });

  it('starts without a code', () => {
    expect(usePendingJoinStore.getState().code).toBeNull();
  });

  it('keeps the code it was given', () => {
    usePendingJoinStore.getState().setCode('ABCD1234');

    expect(usePendingJoinStore.getState().code).toBe('ABCD1234');
  });

  it('clears the code once it is consumed', () => {
    usePendingJoinStore.getState().setCode('ABCD1234');

    usePendingJoinStore.getState().clear();

    expect(usePendingJoinStore.getState().code).toBeNull();
  });
});
