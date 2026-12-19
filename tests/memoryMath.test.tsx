import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ProgressDashboardPage } from '@/features/progress/pages/ProgressDashboardPage';
import MemoryMath from '@/features/progress/memory-math/MemoryMath';
import { digits, fact, getBases, makeRound, topics } from '@/features/progress/memory-math/engine';
import { useIqArenaStore } from '@/store/useIqArenaStore';

describe('Memory Math facts', () => {
  it('keeps both shared endpoints and filters the final digit across decades', () => {
    expect(getBases('9', '19', 'easy')).toEqual([10, 11, 12, 13]);
    expect(getBases('9', '19', 'medium')).toEqual([13, 14, 15, 16]);
    expect(getBases('9', '19', 'hard')).toEqual([9, 16, 17, 18, 19]);
    expect(getBases('0', '0', 'easy')).toEqual([0]);
    expect(digits('०१२۳٤５')).toBe('012345');
  });

  it('rejects blank, fractional, reversed, excessive and incompatible ranges', () => {
    for (const [from, to] of [['', '2'], ['-2', '2'], ['1.2', '4'], ['3', '1'], ['1', '1000'], ['7', '9']]) {
      expect(getBases(from, to, 'easy')).toEqual([]);
    }
  });

  it('uses exact inverse pairs even at both limits', () => {
    for (const n of [0, 3, 16, 999]) {
      expect(fact('squareRoots', n)).toEqual({ prompt: '√' + n ** 2, answer: n });
      expect(fact('cubeRoots', n)).toEqual({ prompt: '∛' + n ** 3, answer: n });
      expect(fact('squares', n).answer).toBe(n * n);
      expect(fact('cubes', n).answer).toBe(n * n * n);
    }
    expect(fact('tables', 13, 12)).toEqual({ prompt: '13 × 12', answer: 156 });
  });

  it('samples without duplicates, capping the length at available facts', () => {
    for (const topic of topics) {
      const deck = makeRound(topic, [3, 6]);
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
  it('opens from More Games and returns without changing Speed Math settings', async () => {
    useIqArenaStore.getState().setActiveActivity('hub');
    const before = useIqArenaStore.getState().selectedMainTopics;
    render(<MemoryRouter><ProgressDashboardPage /></MemoryRouter>);
    fireEvent.click(within(screen.getByTestId('game-card-memory-math')).getByRole('button'));
    expect(await screen.findByText('Learn', {}, { timeout: 5000 })).toBeInTheDocument();
    click('Back to IQ Arena');
    expect(screen.getByTestId('featured-speed-math-card')).toBeInTheDocument();
    expect(useIqArenaStore.getState().selectedMainTopics).toEqual(before);
  });

  it('pages through unfiltered tables and all four power and root topics', () => {
    render(<MemoryMath language="en" onBack={vi.fn()} />);
    range('7', '8');
    expect(screen.getByRole('button', { name: /Start practice/ })).toBeDisabled();
    click('Learn');
    expect(screen.getByText('7 × 12 =')).toHaveTextContent('84');
    click('Next');
    expect(screen.getByText('8 × 12 =')).toHaveTextContent('96');
    for (const [button, prompt] of [['Squares', '7²'], ['Cubes', '7³'], ['Square roots', '√49'], ['Cube roots', '∛343']]) {
      click(button);
      expect(screen.getByText(prompt + ' =')).toBeInTheDocument();
      expect(screen.getByText('Memory trick')).toBeInTheDocument();
    }
  });

  it('handles incorrect answers, retries, keyboard digits, and perfect rounds', () => {
    render(<MemoryMath language="en" onBack={vi.fn()} />);
    click('Squares');
    range('3', '3');
    click(/Start practice/);
    click('2');
    click('Submit');
    expect(screen.getByRole('status')).toHaveTextContent('Not quite');
    expect(screen.getByText('3² = 9')).toBeInTheDocument();
    click('See results');
    click('Retry mistakes');
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: '९' } });
    click('Submit');
    expect(screen.getByText('Correct!')).toBeInTheDocument();
    click('See results');
    expect(screen.getByText('Perfect round!')).toBeInTheDocument();
    click('Play again');
    expect(screen.getByLabelText('Your answer')).toHaveValue('');
  });

  it('advances between facts and retries only the missed one', () => {
    render(<MemoryMath language="en" onBack={vi.fn()} />);
    click('Square roots');
    range('1', '2');
    click(/Start practice/);
    const prompt = screen.getByRole('heading').textContent;
    click('Show answer');
    click('Next');
    expect(screen.getByRole('heading').textContent).not.toBe(prompt);
    click(prompt === '√1' ? '2' : '1');
    click('Submit');
    click('See results');
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    click('Retry mistakes');
    expect(screen.getByRole('heading').textContent).toBe(prompt);
    expect(screen.getByText('Question 1/1')).toBeInTheDocument();
  });

  it('counts revealing zero as missed and submitting zero as correct', () => {
    render(<MemoryMath language="en" onBack={vi.fn()} />);
    click('Cube roots');
    range('0', '0');
    click(/Start practice/);
    click('Show answer');
    expect(screen.getByRole('status')).toHaveTextContent('Answer revealed');
    click('See results');
    click('Retry mistakes');
    click('0');
    click('Submit');
    expect(screen.getByText('Correct!')).toBeInTheDocument();
  });
});
