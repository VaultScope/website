import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../../i18n';
import { matchesProductCategory, normalizeCatalogProduct, SAFE_DEFAULT_TAX_CONFIG } from '../../lib/catalog';
import { catalog } from '../../test/landingCatalog';
import type { Plans } from './catalog';
import { HardwarePlans } from './HardwarePlans';

const servers = catalog.map((p) => normalizeCatalogProduct(p)).filter((p) => matchesProductCategory(p, 'dedicated'));

function open(props: Partial<Plans & { kind: 'dedicated' | 'vps'; soon: ReactNode }> = {}, path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <LanguageProvider>
        <HardwarePlans kind="dedicated" plans={servers} loading={false} failed={false} tax={SAFE_DEFAULT_TAX_CONFIG} retry={vi.fn()} {...props} />
      </LanguageProvider>
    </MemoryRouter>,
  );
}
const names = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.firstChild!.textContent);
/** The pill itself; one that filters is followed by a button to clear it. */
const pill = (name: string) => screen.getAllByRole('button', { name: new RegExp(`^${name}`) })[0];
/** Opens the panel of a pill. */
const panel = async (name: string) => {
  await userEvent.click(pill(name));
  return within(screen.getByRole('dialog', { name }));
};
const slide = (handle: HTMLElement, stop: number) => fireEvent.change(handle, { target: { value: String(stop) } });

describe('HardwarePlans', () => {
  it('filters by a range, says so on the pill, and can be cleared', async () => {
    open();
    expect(screen.getByRole('status')).toHaveTextContent('3 servers');
    const ram = await panel('RAM');
    slide(ram.getByRole('slider', { name: 'Size, at least' }), 1);
    expect(names()).toEqual(['AMD Ryzen 9950X']);
    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 servers');
    expect(pill('RAM')).toHaveTextContent('RAM from 256 GB');
    expect(ram.getByRole('slider', { name: 'Size, at least' })).toHaveAttribute('aria-valuetext', '256\u00a0GB');

    await userEvent.click(screen.getByRole('button', { name: 'Clear RAM' }));
    expect(names()).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument();
  });

  it('keeps the handles in order', async () => {
    open();
    const storage = await panel('Storage');
    const [min, max] = storage.getAllByRole('slider');
    slide(max, 0);
    slide(min, 1);
    expect([min, max].map((handle) => (handle as HTMLInputElement).value)).toEqual(['0', '0']);
    expect(names()).toHaveLength(2);
  });

  it('has a pill for each part, and counts what each kind would show', async () => {
    open();
    expect(within(screen.getByRole('group', { name: 'Filters' })).getAllByRole('button').map((b) => b.textContent)).toEqual(['Price', 'Location', 'Processor', 'RAM', 'Storage', 'Uplink', 'GPU']);
    const chips = (dialog: ReturnType<typeof within>) => dialog.getAllByRole('button').filter((b) => b.hasAttribute('aria-pressed')).map((b) => `${b.textContent}${b.getAttribute('aria-disabled') === 'true' ? ' off' : ''}`);
    const cpu = await panel('Processor');
    expect(chips(cpu)).toEqual(['AMD 3', 'Intel 0 off', 'ARM 0 off']);
    await userEvent.click(cpu.getByRole('button', { name: /^Intel/ }));
    expect(names()).toHaveLength(3);
    // There is only one number of cores, so there is nothing to slide.
    expect(cpu.queryByRole('slider')).not.toBeInTheDocument();
    expect(cpu.getByText('the same for all')).toBeInTheDocument();

    const gpu = await panel('GPU');
    await userEvent.click(gpu.getByRole('button', { name: /^With GPU/ }));
    expect(names()).toEqual(['AMD EPYC 4545P']);
    expect(chips(gpu)).toEqual(['With GPU 1', 'Without GPU 2']);
    // Both together are everything.
    await userEvent.click(gpu.getByRole('button', { name: /^Without GPU/ }));
    expect(names()).toHaveLength(3);
    expect(chips(await panel('Storage'))).toEqual(['NVMe 3', 'SSD 0 off', 'HDD 0 off']);
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByRole('status')).toHaveTextContent(/^3 servers$/);
  });

  it('leaves the focus where it makes sense when a button does away with itself', async () => {
    open();
    slide((await panel('RAM')).getByRole('slider', { name: 'Size, at least' }), 1);
    await userEvent.click(screen.getByRole('button', { name: 'Clear RAM' }));
    expect(pill('RAM')).toHaveFocus();

    const gpu = await panel('GPU');
    await userEvent.click(gpu.getByRole('button', { name: /^With GPU/ }));
    slide((await panel('RAM')).getByRole('slider', { name: 'Size, at least' }), 1);
    expect(names()).toHaveLength(0);
    // Switched off, this one has no servers left to offer.
    const chip = (await panel('GPU')).getByRole('button', { name: /^With GPU/ });
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-disabled', 'true');
    expect(chip).toHaveFocus();
    expect(names()).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(pill('Price')).toHaveFocus();
  });

  it('counts a single server as one', () => {
    open({ plans: servers.slice(0, 1) });
    expect(screen.getByRole('status')).toHaveTextContent(/^1 server$/);
  });

  it('moves a handle with a finger that taps or goes sideways, but not with one that scrolls the page', async () => {
    open();
    const ram = await panel('RAM');
    const [min] = ram.getAllByRole('slider') as HTMLInputElement[];
    const slider = min.closest<HTMLElement>('.s-slider')!;
    vi.spyOn(slider.querySelector('.s-line')!, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 100 } as DOMRect);
    const finger = (type: 'Down' | 'Move' | 'Up' | 'Cancel', clientX: number) => fireEvent[`pointer${type}`](slider, { pointerType: 'touch', pointerId: 1, clientX });

    finger('Down', 90);
    finger('Cancel', 90);
    expect(names()).toHaveLength(3);
    // The browser can take a moment to notice that this is scrolling.
    finger('Down', 40);
    finger('Move', 95);
    expect(names()).toHaveLength(1);
    finger('Cancel', 95);
    expect(names()).toHaveLength(3);

    finger('Down', 45);
    expect(names()).toHaveLength(3);
    finger('Move', 95);
    finger('Up', 95);
    expect(names()).toEqual(['AMD Ryzen 9950X']);
    finger('Down', 5);
    finger('Up', 5);
    expect(names()).toHaveLength(3);
  });

  it.each(['dedicated', 'vps'] as const)('filters %s by location', async (kind) => {
    const at = (name: string, location: string) => normalizeCatalogProduct({ id: name, name, category: kind, price: '5', specs: { cpu: `${name} (4 Cores)`, ram: '8 GB', disk: '80 GB NVMe', location } });
    open({ kind, plans: [at('AMD One', 'Falkenstein, DE (DE-FSN1)'), at('AMD Two', 'Amsterdam, NL'), at('AMD Three', 'Amsterdam, NL')] });
    const location = within((await panel('Location')).getByRole('group', { name: 'Location' }));
    expect(location.getAllByRole('button').map((b) => b.textContent)).toEqual(['Amsterdam, NL 2', 'Falkenstein, DE 1']);
    await userEvent.click(location.getByRole('button', { name: 'Falkenstein, DE 1' }));
    expect(names()).toHaveLength(1);
    expect(pill('Location')).toHaveTextContent('Location: Falkenstein, DE');
  });

  it('closes the panel with Escape and gives the focus back, and with a click elsewhere', async () => {
    open();
    await panel('RAM');
    expect(screen.getByRole('dialog')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(pill('RAM')).toHaveFocus();
    await panel('RAM');
    await userEvent.click(screen.getAllByRole('heading', { level: 3 })[0]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('offers a way back when nothing matches', async () => {
    open();
    await userEvent.click((await panel('GPU')).getByRole('button', { name: /^With GPU/ }));
    slide((await panel('RAM')).getByRole('slider', { name: 'Size, at least' }), 1);
    expect(screen.getByText('No server matches these filters.')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Reset' })[1]);
    expect(names()).toHaveLength(3);
    // The next Tab leads to the first server.
    await userEvent.tab();
    expect(screen.getAllByRole('button', { name: /^Specs of/ })[0]).toHaveFocus();
  });

  it('opens the specs of a server with its button, several at a time', async () => {
    open();
    const [epyc, ryzen] = screen.getAllByRole('button', { name: /^Specs of/ });
    const panel = document.getElementById(ryzen.getAttribute('aria-controls')!)!;
    expect(panel).not.toHaveAttribute('data-open');
    await userEvent.click(epyc);
    await userEvent.click(ryzen);
    expect(epyc).toHaveAttribute('aria-expanded', 'true');
    expect(panel).toHaveAttribute('data-open');
    expect(Object.fromEntries([...panel.querySelectorAll('dl > div')].map((row) => [row.children[0].textContent, row.children[1].textContent!.replaceAll('\u00a0', ' ')]))).toEqual({
      Processor: 'AMD Ryzen 9950X',
      'CPU cores': '16 cores, 32 threads',
      RAM: '256 GB DDR5',
      Storage: '2 × 4 TB NVMe (PCIe 4.0), 8 TB in total',
      Location: 'Amsterdam, NL',
      'Ready in': 'pre-order, up to 2 weeks',
    });
    await userEvent.click(ryzen);
    expect(panel).not.toHaveAttribute('data-open');
  });

  it('filters VPS plans by vCPU', async () => {
    const vps = [2, 4].map((cpu) => normalizeCatalogProduct({ id: `v${cpu}`, name: `VPS ${cpu}`, category: 'vps', price: '5', specs: { cpu, ram: '4 GB', disk: '40 GB NVMe' } }));
    open({ kind: 'vps', plans: vps });
    slide((await panel('Processor')).getByRole('slider', { name: 'vCPU, at most' }), 0);
    expect(names()).toEqual(['VPS 2']);
  });

  it.each(['dedicated', 'vps'] as const)('filters %s by price, in round steps', async (kind) => {
    const at = (price: string) => normalizeCatalogProduct({ id: price, name: `AMD ${price}`, category: kind, price, specs: { cpu: `AMD ${price}` } });
    open({ kind, plans: ['321.36', '590.06', '1073.72'].map(at) });
    const price = await panel('Price');
    const [min, max] = price.getAllByRole('slider');
    expect([min, max].map((handle) => handle.getAttribute('aria-valuetext'))).toEqual(['€300', '€1,100']);
    slide(max, 6);
    expect(names()).toEqual(['AMD 321.36', 'AMD 590.06']);
    expect(pill('Price')).toHaveTextContent('Price: up to €600');
    slide(min, 1);
    expect(names()).toEqual(['AMD 590.06']);
    expect(pill('Price')).toHaveTextContent('Price: €350 to €600');
  });

  it.each(['dedicated', 'vps'] as const)('has all filters for %s also without any product', async (kind) => {
    open({ kind, plans: [], soon: <p>Coming soon</p> });
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Nothing on sale yet');
    for (const name of ['Price', 'Processor', 'RAM', 'Storage']) expect((await panel(name)).getAllByRole('slider')).toHaveLength(2);
    for (const name of ['Location', 'Uplink', 'GPU']) {
      const [first] = within((await panel(name)).getAllByRole('group')[0]).getAllByRole('button');
      expect(first).toBeEnabled();
      await userEvent.click(first);
      expect(first).toHaveAttribute('aria-pressed', 'true');
    }
    expect(pill('Location')).toHaveTextContent('Location: Amsterdam, NL');
  });

  it('keeps what is chosen when the servers arrive', async () => {
    const list = (plans: typeof servers) => (
      <MemoryRouter>
        <HardwarePlans kind="dedicated" plans={plans} loading={!plans.length} failed={false} tax={SAFE_DEFAULT_TAX_CONFIG} retry={vi.fn()} />
      </MemoryRouter>
    );
    const { rerender } = render(list([]));
    slide((await panel('RAM')).getByRole('slider', { name: 'Size, at least' }), 3);
    rerender(list(servers));
    expect(names()).toEqual(['AMD Ryzen 9950X']);
    expect(screen.getByRole('slider', { name: 'Size, at least' })).toHaveAttribute('aria-valuetext', '256\u00a0GB');
  });

  it('speaks German on /de', async () => {
    open({}, '/de/');
    slide((await panel('Speicherplatz')).getByRole('slider', { name: 'Größe, mindestens' }), 2);
    expect(pill('Speicherplatz')).toHaveTextContent('ab 8 TB');
    expect(screen.getByRole('status')).toHaveTextContent('1 von 3 Servern');
    expect(screen.getByRole('button', { name: /^Details zu/ })).toBeInTheDocument();
  });
});
