import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import type { FullThread, Post, Thread } from '../lib/forum';
import { forget } from '../lib/live';
import { ForumCategory } from './ForumCategory';
import { ForumList } from './ForumList';
import { ForumThread } from './ForumThread';

vi.mock('../lib/api', () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() } }));
const get = vi.mocked(api.get);

/** A signed-in customer, as the sign-in page stores them. */
function signIn(username = 'mark_s') {
  localStorage.setItem('vs_claims', JSON.stringify({ sub: '1', email: 'mark@example.com', role: 'customer', audience: 'storefront', iat: 0, exp: Date.now() / 1000 + 3600, username }));
}

const thread = (more: Partial<Thread> = {}): Thread => ({
  slug: 'bird2-abc123', category: 'networking', title: 'BIRD2 on Debian', author: { username: 'tim', team: false }, replies: 1, solved: false, locked: false,
  created_at: '2026-12-20T10:00:00Z', last_activity_at: '2026-12-20T11:00:00Z', ...more,
});
const post = (id: string, more: Partial<Post> = {}): Post => ({
  id, author: { username: 'tim', team: false }, body: `Text of ${id}`, opening: false, solution: false, mine: false, created_at: '2026-12-20T10:00:00Z', edited_at: null, ...more,
});
const full = (more: Partial<FullThread> = {}): FullThread => ({
  slug: 'bird2-abc123', category: 'networking', title: 'BIRD2 on Debian', author: { username: 'tim', team: false }, locked: false, mine: false, solution_post_id: null,
  replies: 1, people: 2, created_at: '2026-12-20T10:00:00Z', last_activity_at: '2026-12-20T11:00:00Z',
  posts: [post('one', { opening: true }), post('two', { author: { username: 'nora', team: true } })], page: 1, pages: 1, ...more,
});

/** What the API answers, by the start of the path. The longest one wins. */
function answers(all: Record<string, unknown>) {
  get.mockImplementation((path: string) => {
    const start = Object.keys(all).filter((s) => path.startsWith(s)).sort((a, b) => b.length - a.length)[0];
    const answer = start && all[start];
    return answer instanceof Error ? Promise.reject(answer) : answer ? Promise.resolve(answer) : Promise.reject(new Error(`not mocked: ${path}`));
  });
}
const asked = () => get.mock.calls.map(([path]) => path);

const Address = () => <output data-testid="address">{useLocation().pathname + useLocation().search}</output>;
const open = (address: string) =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <Address />
      <Routes>
        <Route path="/resources/forum" element={<ForumList />} />
        <Route path="/resources/forum/:category" element={<ForumCategory />} />
        <Route path="/resources/forum/:category/:threadId" element={<ForumThread />} />
      </Routes>
    </MemoryRouter>,
  );
const T = '/storefront/forum/threads/bird2-abc123';
const HERE = '/resources/forum/networking/bird2-abc123';

beforeEach(() => {
  localStorage.clear();
  forget();
  vi.clearAllMocks();
});

describe('The forum’s start page', () => {
  it('shows the latest discussions, and how much is written in each category', async () => {
    answers({ '/storefront/forum': { categories: [{ category: 'networking', threads: 1, replies: 4 }], latest: [thread({ solved: true })] } });
    open('/resources/forum');
    expect(await screen.findByRole('link', { name: 'BIRD2 on Debian' })).toHaveAttribute('href', HERE);
    expect(screen.getByText('tim, in Networking')).toBeInTheDocument();
    expect(screen.getByText('Solved')).toBeInTheDocument();
    expect(screen.getByText('1 discussion, 4 replies')).toBeInTheDocument();
  });

  it('searches in the whole forum', async () => {
    answers({ '/storefront/forum': { categories: [], latest: [] }, '/storefront/forum/threads': { items: [thread()], total: 1, page: 1, pages: 1 } });
    open('/resources/forum');
    fireEvent.change(screen.getByRole('textbox', { name: 'Search the forum' }), { target: { value: 'bird & co' } });
    expect(await screen.findByRole('link', { name: 'BIRD2 on Debian' })).toBeInTheDocument();
    await waitFor(() => expect(asked()).toContain('/storefront/forum/threads?q=bird+%26+co'));
    expect(screen.getByTestId('address')).toHaveTextContent('/resources/forum?q=bird+%26+co');
  });
});

describe('A category', () => {
  const list = (items: Thread[], more = {}) => answers({ '/storefront/forum/threads': { items, total: items.length, page: 1, pages: 1, ...more } });

  it('says so when it doesn’t exist, or when nobody has written in it', async () => {
    list([]);
    const { unmount } = open('/resources/forum/constructor');
    expect(screen.getByRole('heading', { name: 'Category not found' })).toBeInTheDocument();
    unmount();
    open('/resources/forum/storage');
    expect(await screen.findByText('No discussions yet')).toBeInTheDocument();
    expect(asked()).toEqual(['/storefront/forum/threads?category=storage']);
  });

  it('leads from page to page', async () => {
    list([thread()], { pages: 3 });
    open('/resources/forum/networking');
    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));
    await waitFor(() => expect(asked()).toContain('/storefront/forum/threads?category=networking&page=2'));
    expect(screen.getByTestId('address')).toHaveTextContent('/resources/forum/networking?page=2');
  });

  it('sends signed-out visitors to the sign-in, which leads back to the form', () => {
    list([]);
    localStorage.setItem('vs_username', 'left_over');
    open('/resources/forum/networking?new');
    expect(screen.getByRole('link', { name: 'Sign in to start a discussion' })).toHaveAttribute('href', `/login?redirect=${encodeURIComponent('/resources/forum/networking?new')}`);
    expect(screen.queryByRole('textbox', { name: 'Title' })).not.toBeInTheDocument();
  });

  it('publishes a discussion and opens it', async () => {
    signIn();
    answers({ '/storefront/forum/threads': { items: [], total: 0, page: 1, pages: 1 }, [T]: full() });
    vi.mocked(api.post).mockResolvedValue({ category: 'networking', slug: 'bird2-abc123' });
    open('/resources/forum/networking?new');
    expect(screen.getByText('mark_s')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Title' }), 'BIRD2 on Debian');
    await userEvent.type(screen.getByRole('textbox', { name: 'Your post' }), 'How do I announce both?');
    await userEvent.click(screen.getByRole('button', { name: 'Publish' }));
    // The name isn't sent: the API takes the one of the account.
    expect(api.post).toHaveBeenCalledWith('/storefront/forum/threads', { category: 'networking', title: 'BIRD2 on Debian', body: 'How do I announce both?' });
    expect(await screen.findByRole('heading', { level: 1, name: 'BIRD2 on Debian' })).toBeInTheDocument();
  });

  it('keeps what was written when it can’t be published', async () => {
    signIn();
    list([]);
    vi.mocked(api.post).mockRejectedValue(new Error('That was a lot of posts in a short time. Please wait a few minutes.'));
    open('/resources/forum/networking?new');
    await userEvent.type(screen.getByRole('textbox', { name: 'Title' }), 'A question');
    await userEvent.type(screen.getByRole('textbox', { name: 'Your post' }), 'Text');
    await userEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That was a lot of posts in a short time.');
    expect(screen.getByRole('textbox', { name: 'Your post' })).toHaveValue('Text');
  });
});

describe('A discussion', () => {
  it('shows the posts, who belongs to us and whose account is gone', async () => {
    answers({ [T]: full({ posts: [post('one', { opening: true, author: { username: null, team: false } }), post('two', { author: { username: 'nora', team: true }, body: 'Use `birdc`' })] }) });
    open(HERE);
    const [first, second] = await screen.findAllByRole('article');
    expect(within(first).getByText('Deleted account')).toBeInTheDocument();
    expect(within(second).getByText('VaultScope team')).toBeInTheDocument();
    expect(within(second).getByText('birdc').tagName).toBe('CODE');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', `/login?redirect=${encodeURIComponent(HERE)}`);
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  });

  it('leads from an old category to the one it was moved to', async () => {
    answers({ [T]: full() });
    open('/resources/forum/storage/bird2-abc123?post=two');
    await waitFor(() => expect(screen.getByTestId('address')).toHaveTextContent(`${HERE}?post=two`));
  });

  it('says when it doesn’t exist, but not when the API is only out of reach', async () => {
    answers({ [T]: Object.assign(new Error('This discussion does not exist or was removed.'), { status: 404 }) });
    const { unmount } = open(HERE);
    expect(await screen.findByRole('heading', { name: 'Discussion not found' })).toBeInTheDocument();
    unmount();
    forget();
    answers({ [T]: new Error('Failed to fetch') });
    open(HERE);
    expect(await screen.findByRole('heading', { name: 'The discussion can’t be loaded' })).toBeInTheDocument();
  });

  it('takes a reply and leads to it', async () => {
    signIn();
    answers({ [T]: full() });
    vi.mocked(api.post).mockResolvedValue(post('three', { mine: true }));
    open(HERE);
    const field = await screen.findByRole('textbox', { name: 'Your post' });
    await userEvent.type(field, 'That fixed it.');
    await userEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(api.post).toHaveBeenCalledWith(`${T}/posts`, { body: 'That fixed it.' });
    await waitFor(() => expect(asked()).toContain(`${T}?post=three`));
    expect(screen.getByRole('textbox', { name: 'Your post' })).toHaveValue('');
  });

  it('keeps a reply that was begun while a link to a post is followed', async () => {
    signIn();
    answers({ [T]: full() });
    open(HERE);
    await userEvent.type(await screen.findByRole('textbox', { name: 'Your post' }), 'Half a rep');
    get.mockImplementation(() => new Promise(() => {}));
    await userEvent.click(screen.getAllByTitle('Link to this post')[1]);
    expect(screen.getByTestId('address')).toHaveTextContent('?post=two');
    expect(screen.getByRole('textbox', { name: 'Your post' })).toHaveValue('Half a rep');
  });

  it('lets people change and delete only their own posts', async () => {
    signIn();
    answers({ [T]: full({ posts: [post('one', { opening: true }), post('two', { mine: true })] }) });
    vi.mocked(api.patch).mockResolvedValue({ ok: true });
    vi.mocked(api.delete).mockResolvedValue({ thread_removed: false });
    open(HERE);
    const [first, second] = await screen.findAllByRole('article');
    expect(within(first).queryByRole('button')).not.toBeInTheDocument();
    await userEvent.click(within(second).getByRole('button', { name: 'Edit' }));
    expect(within(second).queryByRole('textbox', { name: 'Title' })).not.toBeInTheDocument();
    await userEvent.type(within(second).getByRole('textbox', { name: 'Your post' }), ' and more');
    await userEvent.click(within(second).getByRole('button', { name: 'Save' }));
    expect(api.patch).toHaveBeenCalledWith('/storefront/forum/posts/two', { body: 'Text of two and more' });

    await userEvent.click(await within(second).findByRole('button', { name: 'Delete' }));
    expect(api.delete).not.toHaveBeenCalled();
    await userEvent.click(within(second).getByRole('button', { name: 'Delete' }));
    expect(api.delete).toHaveBeenCalledWith('/storefront/forum/posts/two');
  });

  it('lets whoever asked choose the solution, and take the choice back', async () => {
    signIn();
    answers({ [T]: full({ mine: true, solution_post_id: 'three', posts: [post('one', { opening: true, mine: true }), post('two'), post('three', { solution: true })] }) });
    vi.mocked(api.put).mockResolvedValue({ ok: true });
    open(HERE);
    const [first, second, third] = await screen.findAllByRole('article');
    expect(within(first).queryByRole('button', { name: 'Mark as solution' })).not.toBeInTheDocument();
    await userEvent.click(within(second).getByRole('button', { name: 'Mark as solution' }));
    expect(api.put).toHaveBeenLastCalledWith(`${T}/solution`, { post_id: 'two' });
    await userEvent.click(within(third).getByRole('button', { name: 'Unmark solution' }));
    expect(api.put).toHaveBeenLastCalledWith(`${T}/solution`, { post_id: null });
  });

  it('can’t be changed once it is closed', async () => {
    signIn();
    answers({ [T]: full({ locked: true, mine: true, posts: [post('one', { opening: true, mine: true }), post('two')] }) });
    open(HERE);
    expect(await screen.findByText(/This discussion is closed/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Edit|Delete|solved/ })).not.toBeInTheDocument();
  });
});
