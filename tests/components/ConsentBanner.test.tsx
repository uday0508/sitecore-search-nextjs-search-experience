import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CloudSDKProvider } from '../../components/CloudSDKProvider';
import { ConsentBanner } from '../../components/ConsentBanner';
import { CONSENT_COOKIE } from '../../lib/sitecore-search/consent';

function clearCookie() {
  document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/`;
}

describe('ConsentBanner', () => {
  beforeEach(clearCookie);

  it('is shown when consent is unknown and stores the choice', () => {
    render(
      <CloudSDKProvider settings={null} initialConsent="unknown">
        <ConsentBanner />
      </CloudSDKProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: /accept/i }));
    expect(screen.queryByRole('region', { name: /cookie consent/i })).not.toBeInTheDocument();
    expect(document.cookie).toContain(`${CONSENT_COOKIE}=granted`);
  });

  it('is hidden once a choice exists', () => {
    render(
      <CloudSDKProvider settings={null} initialConsent="denied">
        <ConsentBanner />
      </CloudSDKProvider>,
    );
    expect(screen.queryByRole('region', { name: /cookie consent/i })).not.toBeInTheDocument();
  });
});
