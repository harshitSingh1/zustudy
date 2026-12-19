import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ProgressDashboardPage } from '@/features/progress/pages/ProgressDashboardPage';
import MemoryMath from '@/features/progress/memory-math/MemoryMath';
import { digits, fact, getBases, makeChoices, makeRound, practicePool, topics } from '@/features/progress/memory-math/engine';
import { useIqArenaStore } from '@/store/useIqArenaStore';

describe('Memory Math facts', () => {
  it('keeps every table number and filters only the multiplier, including ×10 for digit zero', () => {
    const range = getBases('87', '88');
    for (const [level, expected] of [
      ['easy', [1, 2, 3, 4, 10]],
      ['medium', [3, 4, 5, 6, 7]],
      ['hard', [6, 7, 8, 9]],
    ] as const) {
      const pool = practicePool('tables', range, level);
      expect(pool.bases).toEqual([87, 88]);
      expect(pool.factors).toEqual(expected);
      const deck = makeRound(pool);
      expect(deck).toHaveLength(2 * expected.length);
      for (const n of range) {
        for (const m of expected) expect(deck).toContainEqual({ prompt: `${n} × ${m}`, answer: n * m });
      }
    }
  });

  it('keeps the last-digit filter on bases for powers and on answers for roots', () => {
    const range = getBases('9', '19');
    for (const topic of ['squares', 'cubes', 'squareRoots', 'cubeRoots'] as const) {
      expect(practicePool(topic, range, 'easy').bases).toEqual([10, 11, 12, 13, 14]);
      expect(practicePool(topic, range, 'medium').bases).toEqual([13, 14, 15, 16, 17]);
      expect(practicePool(topic, range, 'hard').bases).toEqual([9, 16, 17, 18, 19]);
    }
    expect(getBases('0', '0')).toEqual([0]);
    expect(digits('०१२۳٤５')).toBe('012345');
  });

  it('rejects blank, fractional, reversed and excessive ranges', () => {
    for (const [from, to] of [['', '2'], ['-2', '2'], ['1.2', '4'], ['3', '1'], ['1', '1000']]) {
      expect(getBases(from, to)).toEqual([]);
    }
  });

  it('uses exact inverse pairs even at both limits', () => {
    for (const n of [0, 3, 16, 999]) {
      expect(fact('squareRoots', n)).toEqual({ prompt: '√' + n ** 2, answer: n });
      expect(fact('cubeRoots', n)).toEqual({ prompt: '∛' + n ** 3, answer: n });
      expect(fact('squares', n).answer).toBe(n * n);
      expect(fact('cubes', n).answer).toBe(n * n * n);
    }
    expect(fact('tables', 13, 10)).toEqual({ prompt: '13 × 10', answer: 130 });
  });

  it('limits each table to its ten distinct multipliers', () => {
    const deck = makeRound(practicePool('tables', [46]));
    expect(deck.map(q => q.answer).sort((a, b) => a - b)).toEqual([46, 92, 138, 184, 230, 276, 322, 368, 414, 460]);
    expect(practicePool('squares', getBases('0', '22'), 'custom', [0, 8]).bases).toEqual([0, 8, 10, 18, 20]);
    expect(makeRound(practicePool('tables', getBases('1', '10'), 'custom', []))).toEqual([]);
  });

  it('supports requested lengths and every eligible pair without repeating prompts', () => {
    const range = getBases('0', '999');
    expect(makeRound(practicePool('tables', range))).toHaveLength(10);
    expect(makeRound(practicePool('tables', range, 'easy', undefined, 73))).toHaveLength(73);
    const deck = makeRound(practicePool('tables', range, 'custom', undefined, 'all'));
    expect(deck).toHaveLength(10000);
    expect(new Set(deck.map(q => q.prompt)).size).toBe(10000);
    expect(deck).toContainEqual({ prompt: '0 × 10', answer: 0 });
    expect(deck).toContainEqual({ prompt: '999 × 10', answer: 9990 });
    for (const topic of topics) {
      const pool = practicePool(topic, range, 'custom', [0, 8], 'all');
      const full = makeRound(pool);
      expect(full.length).toBe(topic === 'tables' ? 2000 : 200);
      expect(new Set(full.map(q => q.prompt)).size).toBe(full.length);
    }
  });

  it('rejects invalid counts and caps requests at the filtered pool size', () => {
    for (const n of [0, -1, 1.5, Infinity, NaN]) {
      expect(makeRound(practicePool('tables', [17], 'medium', undefined, n))).toEqual([]);
    }
    expect(makeRound(practicePool('tables', [17], 'medium', undefined, 150))).toHaveLength(5);
    expect(makeRound(practicePool('tables', [17], 'custom', [], 'all'))).toEqual([]);
  });

  it('always includes the answer among four distinct non-negative options', () => {
    for (const n of [0, 1, 7, 999, 999 ** 3]) {
      const options = makeChoices(n);
      expect(new Set(options).size).toBe(4);
      expect(options).toContain(n);
      expect(Math.min(...options)).toBeGreaterThanOrEqual(0);
    }
  });

  it('samples without duplicates, capping the length at available facts', () => {
    for (const topic of topics) {
      const deck = makeRound(practicePool(topic, [3, 6]));
      expect(deck.length).toBe(topic === 'tables' ? 10 : 2);
      expect(new Set(deck.map(row => row.prompt)).size).toBe(deck.length);
    }
  });
});

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const range = (from: string, to: string) => {
  fireEvent.change(screen.getByLabelText('From'), { target: { value: from } });
  fireEvent.change(screen.getByLabelText('To'), { target: { value: to } });
};

describe('Memory Math controls', () => {
  afterEach(() => { vi.useRealTimers(); });

  function setup() {
    vi.useFakeTimers({ toFake: ['performance', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
    render(<MemoryMath language="en" onBack={vi.fn()} />);
  }
  const tick = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

  it('opens from More Games and returns without changing Speed Math settings', async () => {
    useIqArenaStore.getState().setActiveActivity('hub');
    const before = useIqArenaStore.getState().selectedMainTopics;
    render(<MemoryRouter><ProgressDashboardPage /></MemoryRouter>);
    const cards = screen.getAllByTestId(/^game-card-/);
    expect(cards[0]).toHaveAttribute('data-testid', 'game-card-memory-math');
    expect(cards[1]).toHaveAttribute('data-testid', 'game-card-pattern-forge');
    fireEvent.click(within(screen.getByTestId('game-card-memory-math')).getByRole('button'));
    expect(await screen.findByText('Learn', {}, { timeout: 5000 })).toBeInTheDocument();
    click('Back to IQ Arena');
    expect(screen.getByTestId('featured-speed-math-card')).toBeInTheDocument();
    expect(useIqArenaStore.getState().selectedMainTopics).toEqual(before);
  });

  it('shows complete columns, all topics and worked tricks independent of the practice filter', () => {
    setup();
    range('7', '9');
    click(/Easy/);
    expect(screen.getByRole('button', { name: /Start practice/ })).toBeEnabled();
    click('Learn');
    const tables = screen.getAllByRole('list');
    expect(tables).toHaveLength(2);
    for (const [i, table] of tables.entries()) {
      const rows = within(table).getAllByRole('listitem');
      expect(rows).toHaveLength(10);
      rows.forEach((row, j) => expect(row).toHaveTextContent(`${7 + i} × ${j + 1} = ${(7 + i) * (j + 1)}`));
    }
    expect(screen.getByText('Multiply by 11')).toBeInTheDocument();
    expect(screen.getByText('46 × 5 = 460 ÷ 2 = 230')).toBeInTheDocument();
    click('Next');
    expect(screen.getByText('9 × 10 =').parentElement).toHaveTextContent('90');
    click('Previous');
    for (const [button, prompt] of [['Squares', '7²'], ['Cubes', '7³'], ['Square roots', '√49'], ['Cube roots', '∛343']]) {
      click(button);
      expect(screen.getByText(prompt + ' =')).toBeInTheDocument();
      expect(screen.getByText('Mental maths tricks')).toBeInTheDocument();
    }
  });

  it('edits the default count and recalculates All as filters change', () => {
    setup();
    const field = screen.getByLabelText('Questions');
    const edit = (value: string) => fireEvent.change(field, { target: { value } });
    expect(field).toHaveValue('10');
    for (const bad of ['', '0', '2.5', '-3', '2e2']) {
      edit(bad);
      expect(screen.getByRole('button', { name: /Start practice/ })).toBeDisabled();
    }
    edit('२५');
    expect(field).toHaveValue('25');
    click('All (200)');
    expect(field).toHaveValue('200');
    click(/Hard/);
    expect(field).toHaveValue('80');
    range('17', '19');
    expect(field).toHaveValue('12');
    expect(screen.getByRole('button', { name: 'All (12)' })).toHaveAttribute('aria-pressed', 'true');
    click('All (12)');
    expect(field).toHaveValue('12');
    range('1', '20');
    expect(field).toHaveValue('25');
    click(/Start practice/);
    expect(screen.getByText('Question 1/25')).toBeVisible();
    click('Settings');
    const restored = screen.getByLabelText('Questions');
    expect(restored).toHaveValue('25');
    fireEvent.change(restored, { target: { value: '99999' } });
    expect(restored).toHaveValue('80');
  });

  it('runs All without duplicates, pages the review and preserves the selection on replay', () => {
    setup();
    click('Squares');
    range('1', '21');
    click('All (21)');
    click(/Start practice/);
    const prompts = new Set<string>();
    for (let n = 1; n <= 21; n++) {
      const prompt = screen.getByRole('heading').textContent!;
      prompts.add(prompt);
      const answer = Number(prompt.slice(0, -1)) ** 2;
      click(String(answer));
      tick(900);
    }
    expect(prompts.size).toBe(21);
    expect(screen.getByText('21 / 21')).toBeVisible();
    expect(screen.getAllByRole('listitem')).toHaveLength(20);
    click('Next');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    click('Previous');
    expect(screen.getByText('1–20 / 21')).toBeVisible();
    click('Play again');
    expect(screen.getByText('Question 1/21')).toBeVisible();
  });

  it('counts filtered pairs and preserves the chosen multiplier through replay', () => {
    setup();
    range('87', '87');
    expect(screen.getByText('Multiplier’s last digit')).toBeVisible();
    click(/Easy.*0–4/);
    expect(screen.getByText('· 5 questions')).toBeVisible();
    click(/Medium.*3–7/);
    expect(screen.getByText('· 5 questions')).toBeVisible();
    click(/Hard.*6–9/);
    expect(screen.getByText('· 4 questions')).toBeVisible();
    click(/Custom/);
    click('Clear');
    expect(screen.getByRole('button', { name: /Start practice/ })).toBeDisabled();
    click('0');
    expect(screen.getByText('· 1 question')).toBeVisible();
    click(/Start practice/);
    expect(screen.getByRole('heading')).toHaveTextContent('87 × 10');
    click('870');
    tick(900);
    click('Play again');
    expect(screen.getByRole('heading')).toHaveTextContent('87 × 10');
  });

  it('defaults to all ten custom digits, allows arbitrary subsets and remembers them', () => {
    setup();
    click('Squares');
    range('10', '19');
    for (let i = 0; i < 10; i++) expect(screen.getByRole('button', { name: String(i) })).toHaveAttribute('aria-pressed', 'true');
    click('Clear');
    expect(screen.getByRole('button', { name: /Start practice/ })).toBeDisabled();
    click('2');
    click('8');
    click(/Hard/);
    click(/Custom/);
    expect(screen.getByText('· 2 questions')).toBeInTheDocument();
    click(/Start practice/);
    expect(screen.getByRole('heading').textContent).toMatch(/^(12|18)²$/);
  });

  it('times MCQs, ignores duplicate clicks, advances automatically and excludes feedback from totals', () => {
    setup();
    click('Square roots');
    range('1', '2');
    click(/Start practice/);
    const first = screen.getByRole('heading').textContent;
    const correct = first === '√1' ? '1' : '2';
    const answers = screen.getAllByRole('button', { name: /^\d+$/ });
    expect(answers).toHaveLength(4);
    for (const answer of answers) expect(answer.textContent).toMatch(/^\d+$/);
    const wrong = answers.find(button => button.textContent !== correct);
    expect(wrong).toBeDefined();
    tick(1230);
    fireEvent.click(wrong!);
    fireEvent.click(wrong!);
    expect(screen.getByRole('status')).toHaveTextContent('Not quite');
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    tick(1600);
    expect(screen.getByText('Question 2/2')).toBeVisible();
    tick(2450);
    click(correct === '1' ? '2' : '1');
    expect(screen.getByRole('status')).toHaveTextContent('Correct!');
    tick(900);
    expect(screen.getByText('1 / 2')).toBeVisible();
    expect(screen.getByText('1.23 s')).toBeVisible();
    expect(screen.getByText('2.45 s')).toBeVisible();
    expect(screen.getByText('Total time · 3.68 s')).toBeVisible();
    click('Retry mistakes');
    expect(screen.getByRole('heading').textContent).toBe(first);
    expect(screen.getByText('Question 1/1')).toBeVisible();
    expect(screen.getByText('Total time · 0.00 s')).toBeVisible();
  });

  it('accepts typed native digits and keypad input, resetting the clock on replay', () => {
    setup();
    click('Number input');
    click('Squares');
    range('3', '3');
    click(/Start practice/);
    click('2');
    click('Submit');
    expect(screen.getByRole('status')).toHaveTextContent('3² = 9');
    tick(1600);
    click('Retry mistakes');
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: '९' } });
    tick(1120);
    click('Submit');
    expect(screen.getByRole('status')).toHaveTextContent('Correct!');
    tick(900);
    expect(screen.getByText('Perfect round!')).toBeInTheDocument();
    click('Play again');
    expect(screen.getByLabelText('Your answer')).toHaveValue('');
    expect(screen.getByText('Time · 0.00 s')).toBeVisible();
  });

  it('counts revealing zero as missed and entering zero as correct', () => {
    setup();
    click('Number input');
    click('Cube roots');
    range('0', '0');
    click(/Start practice/);
    click('Show answer');
    expect(screen.getByRole('status')).toHaveTextContent('Answer revealed');
    tick(1600);
    click('Retry mistakes');
    click('0');
    click('Submit');
    expect(screen.getByRole('status')).toHaveTextContent('Correct!');
  });
});
