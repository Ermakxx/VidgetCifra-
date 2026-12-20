import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXPO_PROJECT_NAME } from '../config';

const projectRoot = join(__dirname, '..', '..');
const appJson = JSON.parse(
  readFileSync(join(projectRoot, 'app.json'), 'utf8'),
);
const headerSource = readFileSync(
  join(__dirname, 'components', 'ScreenHeader.tsx'),
  'utf8',
);

describe('app branding (CifraVidget)', () => {
  it('uses CifraVidget as the Expo app name', () => {
    expect(appJson.expo.name).toBe('CifraVidget');
  });

  it('keeps the project name constant in sync with app.json', () => {
    expect(EXPO_PROJECT_NAME).toBe(appJson.expo.name);
  });

  it('shows the CifraVidget wordmark in the main screen header', () => {
    expect(headerSource).toContain('CIFRAVIDGET');
    expect(headerSource).not.toMatch(/MYVIDGET/);
  });
});
