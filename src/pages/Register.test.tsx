import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { LanguageProvider } from '../i18n';
import { Register } from './Register';

function renderRegister(address = '/register') {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[address]}>
        <LanguageProvider>
          <Register />
        </LanguageProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe('Register page', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    window.history.replaceState({}, '', '/register');
  });

  it('renders account credentials, billing address with autofill attributes, company, and EU VAT ID fields', () => {
    renderRegister();

    expect(screen.getByLabelText(/Username/i)).toBeDefined();
    expect(screen.getByLabelText(/Full Name/i)).toBeDefined();
    expect(screen.getByLabelText(/Email/i)).toBeDefined();

    const streetInput = screen.getByLabelText(/Street Address/i) as HTMLInputElement;
    const postalInput = screen.getByLabelText(/Postal Code/i) as HTMLInputElement;
    const cityInput = screen.getByLabelText(/City/i) as HTMLInputElement;
    const countrySelect = screen.getByLabelText(/Country/i) as HTMLSelectElement;
    const companyInput = screen.getByLabelText(/Company/i) as HTMLInputElement;
    const vatInput = screen.getByLabelText(/EU VAT ID/i) as HTMLInputElement;

    expect(streetInput.getAttribute('autocomplete')).toBe('street-address');
    expect(postalInput.getAttribute('autocomplete')).toBe('postal-code');
    expect(cityInput.getAttribute('autocomplete')).toBe('address-level2');
    expect(countrySelect.getAttribute('autocomplete')).toBe('country');
    expect(companyInput.getAttribute('autocomplete')).toBe('organization');
    expect(vatInput).toBeDefined();
  });

  it('autofills street address, postal code, city, and country when selecting an address suggestion', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        {
          display_name: 'Friedrichstraße 123, 10117 Berlin, Germany',
          address: {
            road: 'Friedrichstraße',
            house_number: '123',
            postcode: '10117',
            city: 'Berlin',
            country_code: 'de',
          },
        },
      ],
    } as Response);

    renderRegister();

    const streetInput = screen.getByLabelText(/Street Address/i) as HTMLInputElement;
    await act(async () => {
      streetInput.focus();
      fireEvent.change(streetInput, { target: { value: 'Friedrichstraße 123' } });
    });

    await waitFor(
      () => {
        expect(fetchMock).toHaveBeenCalled();
        expect(screen.getByText('Friedrichstraße 123')).toBeDefined();
      },
      { timeout: 1500 },
    );

    const suggestionBtn = screen.getByText('Friedrichstraße 123');
    await act(async () => {
      fireEvent.click(suggestionBtn);
    });

    expect((screen.getByLabelText(/Street Address/i) as HTMLInputElement).value).toBe(
      'Friedrichstraße 123',
    );
    expect((screen.getByLabelText(/Postal Code/i) as HTMLInputElement).value).toBe('10117');
    expect((screen.getByLabelText(/City/i) as HTMLInputElement).value).toBe('Berlin');
    expect(screen.getByText(/Autofilled/i)).toBeDefined();
  });

  it('submits registration payload including address, company, and VAT ID', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'ok' }),
    } as Response);

    renderRegister();

    fireEvent.change(screen.getByLabelText(/Username/i), { target: { value: 'maxm' } });
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Max Mustermann' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'max@acme.de' } });
    fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: 'SecretPass123!' } });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), {
      target: { value: 'SecretPass123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue to address' }));
    fireEvent.change(screen.getByLabelText(/Street Address/i), {
      target: { value: 'Mainzer Landstraße 50' },
    });
    fireEvent.change(screen.getByLabelText(/Postal Code/i), { target: { value: '60325' } });
    fireEvent.change(screen.getByLabelText(/City/i), { target: { value: 'Frankfurt am Main' } });
    fireEvent.change(screen.getByLabelText(/Company/i), { target: { value: 'Acme Infrastructure GmbH' } });
    fireEvent.change(screen.getByLabelText(/EU VAT ID/i), { target: { value: 'DE123456789' } });

    const submitBtn = screen.getByRole('button', { name: /Create Account/i });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    await waitFor(() => {
      const registerCall = fetchMock.mock.calls.find((c) =>
        String(c[0]).includes('/auth/register'),
      );
      expect(registerCall).toBeDefined();
      const body = JSON.parse((registerCall![1] as RequestInit).body as string);
      expect(body).toMatchObject({
        username: 'maxm',
        name: 'Max Mustermann',
        email: 'max@acme.de',
        address: 'Mainzer Landstraße 50',
        postal_code: '60325',
        city: 'Frankfurt am Main',
        country: 'DE',
        company: 'Acme Infrastructure GmbH',
        vat_id: 'DE123456789',
      });
    });
  });

  const fill = (values: readonly (readonly [RegExp, string])[]) => {
    for (const [label, value] of values) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  };
  /** Says what is wrong at the field itself, and leads there. */
  const pointsTo = async (name: string, reason: string) => {
    const field = screen.getByRole('textbox', { name });
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription(reason);
    await waitFor(() => expect(field).toHaveFocus());
    return field;
  };

  it('stays on the first step until it is complete, and says at each field what is wrong', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 400, json: async () => ({ error: 'An account with this email or username already exists' }) } as Response);
    renderRegister();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to address' }));
    const username = await pointsTo('Username', 'Username is required.');
    expect(screen.queryByRole('textbox', { name: 'City' })).not.toBeInTheDocument();
    fireEvent.change(username, { target: { value: 'maxm' } });
    expect(username).toBeValid();
    expect(username).not.toHaveAccessibleDescription();

    fill([[/Full name/, 'Max Mustermann'], [/Email/, 'max@acme.de'], [/^Password/, 'SecretPass123!'], [/Confirm password/, 'SecretPass123!']]);
    fireEvent.click(screen.getByRole('button', { name: 'Continue to address' }));
    expect(screen.queryByRole('textbox', { name: 'Username' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await pointsTo('Street address', 'Street address is required.');
    fill([[/Street address/, 'Mainzer Landstraße 50'], [/Postal code/, '6032'], [/City/, 'Frankfurt am Main']]);
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await pointsTo('Postal code', 'Please enter a valid 5-digit German postal code (e.g. 10115).');
    expect(fetched.mock.calls.filter(([url]) => String(url).includes('/auth/register'))).toHaveLength(0);
  });

  it('comes back to the email address when the server rejects it, in the language of the page', async () => {
    const answers = [
      { ok: false, status: 400, json: async () => ({ error: 'An account with this email or username already exists' }) } as Response,
      { ok: false, status: 500, json: async () => ({ error: 'Internal server error' }) } as Response,
    ];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (!String(url).includes('/auth/register')) return new Response('[]');
      const answer = answers.shift();
      if (!answer) throw new TypeError('Failed to fetch');
      return answer;
    });
    renderRegister('/de/register');
    fill([[/Benutzername/, 'maxm'], [/Vollständiger Name/, 'Max Mustermann'], [/E-Mail-Adresse/, 'max@acme.de'], [/^Passwort$/, 'SecretPass123!'], [/Passwort bestätigen/, 'SecretPass123!']]);
    const next = () => fireEvent.click(screen.getByRole('button', { name: 'Weiter zur Adresse' }));
    const send = () => fireEvent.click(screen.getByRole('button', { name: 'Konto erstellen' }));
    next();
    fill([[/Straße und Hausnummer/, 'Mainzer Landstraße 50'], [/Postleitzahl/, '60325'], [/Stadt/, 'Frankfurt am Main']]);
    send();
    await screen.findByText(/gibt es schon ein Konto/);
    const email = await pointsTo('E-Mail-Adresse', 'Mit dieser E-Mail-Adresse oder diesem Benutzernamen gibt es schon ein Konto.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // What no field is to blame for is said at the button.
    fireEvent.change(email, { target: { value: 'max2@acme.de' } });
    next();
    send();
    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Konto erstellen' })).toBeEnabled());
    send();
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Prüfen Sie Ihre Internetverbindung'));
  });

  it('signs up for the newsletter only when that is ticked, and only once the account exists', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('{}', { status: 200 }));
    const newsletters = () => fetched.mock.calls.filter(([url]) => String(url).includes('listmonk'));
    for (const tick of [false, true]) {
      const { unmount } = renderRegister();
      for (const [label, value] of [[/Username/, 'maxm'], [/Full name/, 'Max Mustermann'], [/Email/, 'max@acme.de'], [/^Password/, 'SecretPass123!'], [/Confirm password/, 'SecretPass123!']] as const) {
        fireEvent.change(screen.getByLabelText(label), { target: { value } });
      }
      fireEvent.click(screen.getByRole('button', { name: 'Continue to address' }));
      for (const [label, value] of [[/Street address/, 'Weg 1'], [/Postal code/, '60325'], [/City/, 'Frankfurt']] as const) {
        fireEvent.change(screen.getByLabelText(label), { target: { value } });
      }
      const box = screen.getByRole('checkbox', { name: /newsletter/ });
      expect(box).not.toBeChecked();
      if (tick) fireEvent.click(box);
      expect(newsletters()).toHaveLength(0);
      fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
      expect(await screen.findByText(/Open the link we sent to/)).toHaveTextContent('max@acme.de');
      expect(newsletters()).toHaveLength(tick ? 1 : 0);
      unmount();
    }
  });

  it('does not persist unsafe redirect parameters into sessionStorage', () => {
    window.history.replaceState({}, '', '/register?redirect=https://evil.com/phish');
    renderRegister();
    expect(sessionStorage.getItem('vs_redirect')).toBeNull();

    window.history.replaceState({}, '', '/register?redirect=//evil.com');
    renderRegister();
    expect(sessionStorage.getItem('vs_redirect')).toBeNull();
  });

  it('persists valid same-origin relative redirect parameter into sessionStorage', () => {
    window.history.replaceState({}, '', '/register?redirect=%2Fdashboard%2Fvps');
    renderRegister();
    expect(sessionStorage.getItem('vs_redirect')).toBe('/dashboard/vps');
  });

  it('includes all 27 European Union member states and excludes non-EU countries', () => {
    renderRegister();
    const countrySelect = screen.getByLabelText(/Country/i) as HTMLSelectElement;
    const codes = Array.from(countrySelect.querySelectorAll('option')).map((opt) => opt.value);
    const expectedEu27 = [
      'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI',
      'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU',
      'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
    ];
    expect(codes).toHaveLength(27);
    expect([...codes].sort()).toEqual([...expectedEu27].sort());
    for (const nonEu of ['CH', 'NO', 'GB', 'US', 'CA']) {
      expect(codes).not.toContain(nonEu);
    }
  });
});
