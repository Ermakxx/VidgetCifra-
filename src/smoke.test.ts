import { EXPO_PROJECT_NAME } from './config';

describe('Expo project scaffold', () => {
  it('exposes the configured project name for smoke checks', () => {
    expect(EXPO_PROJECT_NAME).toBe('CifraVidget');
  });
});
